"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { geoDistance, geoGraticule10, geoOrthographic, geoPath } from "d3-geo";
import { feature } from "topojson-client";

/* The Places globe. Melbourne is home and every other place is a line out
   from it. Photos hang off the globe on strings, like a kid's mobile, from
   the spot they were taken. A place with several photos hangs as one stack
   until you zoom in far enough for each to hang from its own spot. Drag to
   turn, hold ⌘ (or Ctrl) and scroll to zoom, click a photo to open it. */

const RAD = Math.PI / 180;
const CARD = 76; // hanging photo width, px
const MAX_K = 160;
const FAN_K = 4; // from this zoom, a small group hangs side by side off a crossbar
const FAN_MAX = 3; // bigger groups stay a stack until they come apart

const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const graticule = geoGraticule10();
// a stable small number per string, so each one swings a little differently
const hash = (s) => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);

// zoomed out: one merged land shape. Zoomed in: the coastline drawn country
// by country, because one giant merged continent confuses the globe's clipping
// and can paint the sea as land.
async function loadLand(file, layer = "land") {
  const topo = await (await fetch(file)).json();
  return feature(topo, topo.objects[layer]);
}

const LIGHT = {
  sea: "#f3f3f3",
  grid: "rgba(0,0,0,0.05)",
  land: "#d9d9d9",
  coast: "#cdcdcd",
  line: "rgba(17,17,17,0.28)",
  lineOn: "rgba(17,17,17,0.85)",
  rim: "#d2d2d2",
};
const DARK = {
  sea: "#151413",
  grid: "rgba(255,255,255,0.06)",
  land: "#2c2a28",
  coast: "#3b3835",
  line: "rgba(255,107,26,0.45)",
  lineOn: "rgba(255,107,26,1)",
  rim: "#3b3835",
};

export default function PlacesGlobe({ places, dark = false }) {
  const C = dark ? DARK : LIGHT;
  const home = places.find((p) => p.home) ?? places[0];
  const box = useRef(null);
  const canvas = useRef(null);
  const land = useRef({ coarse: null, fine: null, loadingFine: false });
  const view = useRef({ lon: home.lng + 8, lat: -14, k: 1 });
  const anim = useRef(null);
  const touched = useRef(false);
  const [dims, setDims] = useState({ w: 0, h: 0 });
  const [, setFrame] = useState(0);
  const [active, setActive] = useState(null);
  const [open, setOpen] = useState(null);
  const [hint, setHint] = useState(false);
  const hintTimer = useRef(0);

  const { w, h } = dims;
  const radius = h * 0.44;
  const projection = useCallback(() => {
    const v = view.current;
    return geoOrthographic()
      .translate([w / 2, h * 0.47])
      .scale(radius * v.k)
      .rotate([-v.lon, -v.lat])
      .clipAngle(90)
      .precision(0.4);
  }, [w, h, radius]);

  // ---- the globe itself, on a canvas
  const draw = useCallback(() => {
    const c = canvas.current;
    if (!c || !w) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (c.width !== w * dpr || c.height !== h * dpr) {
      c.width = w * dpr;
      c.height = h * dpr;
    }
    const ctx = c.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    const path = geoPath(projection(), ctx);
    const v = view.current;

    ctx.beginPath();
    path({ type: "Sphere" });
    ctx.fillStyle = C.sea;
    ctx.fill();

    ctx.beginPath();
    path(graticule);
    ctx.strokeStyle = C.grid;
    ctx.lineWidth = 0.6;
    ctx.stroke();

    const l = (v.k > 3 && land.current.fine) || land.current.coarse;
    if (l) {
      // fill each shape on its own: drawn as one path, outlines that wind
      // opposite ways cancel out and the sea can come out as land
      ctx.fillStyle = C.land;
      ctx.strokeStyle = C.coast;
      ctx.lineWidth = 0.5;
      for (const f of l.features || [l]) {
        ctx.beginPath();
        path(f);
        ctx.fill();
        ctx.stroke();
      }
    }

    ctx.lineCap = "round";
    for (const p of places) {
      if (p === home) continue;
      ctx.beginPath();
      path({ type: "LineString", coordinates: [[home.lng, home.lat], [p.lng, p.lat]] });
      ctx.strokeStyle = p.id === active ? C.lineOn : C.line;
      ctx.lineWidth = p.id === active ? 1.8 : 1.1;
      ctx.stroke();
    }

    ctx.beginPath();
    path({ type: "Sphere" });
    ctx.strokeStyle = C.rim;
    ctx.lineWidth = 1;
    ctx.stroke();
  }, [w, h, projection, places, home, active, C]);

  const render = useCallback(() => {
    draw();
    setFrame((f) => f + 1);
  }, [draw]);

  useEffect(() => {
    const ro = new ResizeObserver(([e]) => {
      const width = Math.round(e.contentRect.width);
      setDims({ w: width, h: Math.round(Math.min(Math.max(width * 0.72, 420), 820)) });
    });
    ro.observe(box.current);
    loadLand("/geo/land-110m.json").then((l) => {
      land.current.coarse = l;
      render();
    });
    return () => ro.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    render();
  }, [render]);

  // ---- motion: a slow idle spin, and fly-to animations
  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let raf = 0;
    const loop = (now) => {
      const a = anim.current;
      const v = view.current;
      if (a) {
        const t = Math.min(1, (now - a.t0) / a.dur);
        const e = ease(t);
        v.lon = a.from.lon + a.dLon * e;
        v.lat = a.from.lat + (a.to.lat - a.from.lat) * e;
        let k = Math.exp(Math.log(a.from.k) + (Math.log(a.to.k) - Math.log(a.from.k)) * e);
        k /= 1 + Math.sin(Math.PI * e) * a.pull; // pull back mid-flight on long hops
        v.k = Math.max(1, k);
        if (t >= 1) anim.current = null;
        render();
      } else if (!touched.current && !reduce) {
        v.lon += 0.035;
        render();
      }
      if (v.k > 3 && !land.current.fine && !land.current.loadingFine) {
        land.current.loadingFine = true;
        loadLand("/geo/countries-50m.json", "countries").then((l) => {
          land.current.fine = l;
          render();
        });
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [render]);

  const flyTo = useCallback((to, dur = 1400) => {
    touched.current = true;
    const from = { ...view.current };
    const dLon = ((((to.lon - from.lon) % 360) + 540) % 360) - 180;
    const hop = geoDistance([from.lon, from.lat], [to.lon, to.lat]) / RAD;
    const pull = Math.min(1, hop / 40) * Math.max(0, Math.log(Math.max(from.k, to.k)) * 0.6);
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    anim.current = { from, to, dLon, pull, t0: performance.now(), dur: reduce ? 1 : dur };
  }, []);

  // turn to a place, and zoom until its photos hang from their own spots
  const focus = useCallback(
    (place, subset) => {
      setActive(place.id);
      const pts = (subset || place.photos).map((p) => [p.lng ?? place.lng, p.lat ?? place.lat]);
      // centre on the middle of the group, not its average, so outliers stay in view
      const lons = pts.map((p) => p[0]);
      const lats = pts.map((p) => p[1]);
      const lon = (Math.min(...lons) + Math.max(...lons)) / 2;
      const lat = (Math.min(...lats) + Math.max(...lats)) / 2;
      let k = 2.4;
      let together = false;
      if (pts.length > 1) {
        let spread = 0;
        let closest = Infinity;
        pts.forEach((a, i) => {
          spread = Math.max(spread, geoDistance(a, [lon, lat]));
          pts.slice(i + 1).forEach((b) => (closest = Math.min(closest, geoDistance(a, b))));
        });
        k = (CARD * 1.7) / (radius * Math.max(closest, 1e-4));
        // photos taken a few streets apart can't be pulled apart by zooming:
        // zoom in just far enough for them to hang side by side instead
        if (k > MAX_K) {
          together = true;
          k = Math.max(view.current.k, 6);
        }
        // but never so far that the group spills off the edges
        const halfW = ((Math.max(...lons) - Math.min(...lons)) / 2) * Math.cos(lat * RAD) * RAD;
        const halfH = ((Math.max(...lats) - Math.min(...lats)) / 2) * RAD;
        const fit = Math.min(
          (w / 2 - CARD) / (radius * Math.max(halfW, 1e-4)),
          (h / 2 - CARD * 1.6) / (radius * Math.max(halfH, 1e-4))
        );
        if (!together) k = Math.min(Math.max(Math.min(k, fit), 2.4), MAX_K);
      }
      flyTo({ lon, lat, k });
    },
    [flyTo, radius, w, h]
  );

  const world = () => {
    setActive(null);
    flyTo({ lon: home.lng + 8, lat: -14, k: 1 });
  };

  // ---- drag to turn
  const drag = useRef(null);
  const onDown = (e) => {
    if (e.target.closest("button")) return;
    touched.current = true;
    anim.current = null;
    drag.current = { x: e.clientX, y: e.clientY };
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };
  const onMove = (e) => {
    if (!drag.current) return;
    const v = view.current;
    const per = 1 / (radius * v.k * RAD);
    v.lon -= (e.clientX - drag.current.x) * per;
    v.lat = Math.max(-80, Math.min(80, v.lat + (e.clientY - drag.current.y) * per));
    drag.current = { x: e.clientX, y: e.clientY };
    render();
  };
  const onUp = () => (drag.current = null);

  // ---- hold ⌘ (or Ctrl, which is also what a trackpad pinch sends) to zoom
  // towards the cursor; a plain scroll still scrolls the page
  useEffect(() => {
    const el = box.current;
    const onWheel = (e) => {
      if (!(e.metaKey || e.ctrlKey)) {
        setHint(true);
        clearTimeout(hintTimer.current);
        hintTimer.current = setTimeout(() => setHint(false), 1400);
        return;
      }
      e.preventDefault();
      touched.current = true;
      anim.current = null;
      const r = el.getBoundingClientRect();
      const m = [e.clientX - r.left, e.clientY - r.top];
      const before = projection().invert(m);
      const v = view.current;
      v.k = Math.min(MAX_K, Math.max(1, v.k * Math.exp(-e.deltaY * 0.0025)));
      const after = projection().invert(m);
      if (before && after && !isNaN(before[0]) && !isNaN(after[0])) {
        v.lon += before[0] - after[0];
        v.lat = Math.max(-80, Math.min(80, v.lat + before[1] - after[1]));
      }
      render();
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [projection, render]);

  const zoomBy = (f) => {
    const v = view.current;
    flyTo({ lon: v.lon, lat: v.lat, k: Math.min(MAX_K, Math.max(1, v.k * f)) }, 500);
  };

  const step = (d) =>
    setOpen((o) => (o && o.list.length > 1 ? { ...o, i: (o.i + d + o.list.length) % o.list.length } : o));

  useEffect(() => {
    if (!open) return;
    const onKey = (e) => {
      if (e.key === "Escape") setOpen(null);
      if (e.key === "ArrowRight") step(1);
      if (e.key === "ArrowLeft") step(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  // ---- the mobile: one string per place, or per photo once they've room
  const hangs = [];
  if (w) {
    const proj = projection();
    const v = view.current;
    const centre = [v.lon, v.lat];
    for (const place of places) {
      const pts = place.photos.map((ph) => {
        const ll = [ph.lng ?? place.lng, ph.lat ?? place.lat];
        return { ph, ll, xy: proj(ll) };
      });
      // group photos that would overlap at this zoom; each group hangs as
      // one stack, and a lone photo hangs on its own
      const groups = [];
      for (const pt of pts) {
        const g = groups.find(
          (g) => Math.abs(g[0].xy[0] - pt.xy[0]) < CARD * 1.1 && Math.abs(g[0].xy[1] - pt.xy[1]) < CARD * 1.3
        );
        if (g) g.push(pt);
        else groups.push([pt]);
      }
      const seen = (ll) => geoDistance(ll, centre) < 1.4;
      const whole = groups.length === 1 && pts.length > 1;
      for (const g of groups) {
        const ll = whole ? [place.lng, place.lat] : g[0].ll;
        if (!seen(ll)) continue;
        const first = g[0].ph;
        hangs.push({
          key: whole ? place.id : first.src,
          place,
          photos: g.map((p) => p.ph),
          fan: g.length > 1 && g.length <= FAN_MAX && v.k >= FAN_K,
          samePlace: g.every((p) => p.ph.place === first.place),
          xy: whole ? proj(ll) : g[0].xy,
          label: whole
            ? place.label + (place.home ? " · home" : "")
            : first.short || first.place.split(",")[0],
        });
      }
    }
    hangs.sort((a, b) => a.xy[1] - b.xy[1]);
  }

  return (
    <div className="globe-wrap">
      <div
        ref={box}
        className="globe"
        style={{ height: h || undefined }}
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={onUp}
      >
        <canvas
          ref={canvas}
          style={{ width: w, height: h }}
          role="img"
          aria-label="A globe of the places Arthur has been, with lines drawn out from Melbourne"
        />
        {hangs.map((m) => {
          const n = hash(m.key);
          const len = 26 + (n % 5) * 9; // strings of different lengths
          const swing = (k) => ({
            animationDuration: `${2.8 + ((n + k * 5) % 7) * 0.35}s`,
            animationDelay: `-${((n + k * 3) % 11) * 0.3}s`,
          });
          const card = (ph, i, stack) => (
            <button
              type="button"
              className={`hang-card ${stack ? "is-stack" : ""}`}
              onClick={() => (stack ? focus(m.place, m.photos) : setOpen({ list: m.photos, i }))}
              aria-label={stack ? `${m.label}: ${m.photos.length} photos, zoom in` : `Open photo: ${ph.place}`}
            >
              {stack && <span className="hang-back" />}
              {stack && <span className="hang-back hang-back-2" />}
              <span className="hang-photo">
                <img src={ph.src} alt="" loading="lazy" draggable={false} />
                {ph.video && <span className="hang-play">▶</span>}
              </span>
              <span className="hang-caption">
                {stack ? m.label : m.fan ? (m.samePlace ? ph.note : ph.short || ph.place.split(",")[0]) : m.label}
                {stack && <b> · {m.photos.length}</b>}
              </span>
            </button>
          );

          if (m.fan) {
            // a little mobile: one string to a crossbar, a photo off each end
            const gap = CARD + 12;
            const bar = gap * (m.photos.length - 1);
            return (
              <div
                key={m.key}
                className={`hang ${m.place.id === active ? "is-on" : ""}`}
                style={{ transform: `translate(${m.xy[0]}px, ${m.xy[1]}px)` }}
              >
                <span className="hang-pin" />
                <div className="hang-swing hang-mobile" style={swing(0)}>
                  <span className="hang-string" style={{ height: 22 }} />
                  {m.samePlace && <span className="hang-tag">{m.label}</span>}
                  <span className="hang-bar" style={{ width: bar }}>
                    {m.photos.map((ph, i) => (
                      <span
                        key={ph.src}
                        className="hang-swing hang-arm"
                        style={{ left: i * gap, ...swing(i + 1) }}
                      >
                        <span className="hang-string" style={{ height: 18 + ((n + i * 7) % 3) * 12 }} />
                        {card(ph, i, false)}
                      </span>
                    ))}
                  </span>
                </div>
              </div>
            );
          }

          const stack = m.photos.length > 1;
          return (
            <div
              key={m.key}
              className={`hang ${m.place.id === active ? "is-on" : ""}`}
              style={{ transform: `translate(${m.xy[0]}px, ${m.xy[1]}px)` }}
            >
              <span className="hang-pin" />
              <div className="hang-swing" style={swing(0)}>
                <span className="hang-string" style={{ height: len }} />
                {card(m.photos[0], 0, stack)}
              </div>
            </div>
          );
        })}
        <p className={`globe-hint ${hint ? "is-on" : ""}`}>Hold ⌘ and scroll to zoom</p>
      </div>

      <div className="globe-tools">
        <button type="button" onClick={() => zoomBy(2)} aria-label="Zoom in">+</button>
        <button type="button" onClick={() => zoomBy(0.5)} aria-label="Zoom out">−</button>
        <button type="button" onClick={world}>Whole world</button>
        <span className="globe-sep" />
        {places.map((p) => (
          <button
            key={p.id}
            type="button"
            onClick={() => focus(p)}
            className={`globe-place ${p.id === active ? "is-on" : ""}`}
          >
            {p.label}
            {p.photos.length > 1 ? ` · ${p.photos.length}` : ""}
          </button>
        ))}
        <span className="globe-tip">Drag to turn · ⌘ + scroll to zoom</span>
      </div>

      {open &&
        (() => {
          const ph = open.list[open.i];
          const many = open.list.length > 1;
          return createPortal(
            <div className="lightbox" role="dialog" aria-modal="true" aria-label={ph.place} onClick={() => setOpen(null)}>
              <figure onClick={(e) => e.stopPropagation()}>
                {ph.video ? (
                  <video key={ph.video} src={ph.video} poster={ph.src} autoPlay muted loop playsInline aria-label={ph.alt} />
                ) : (
                  <img key={ph.src} src={ph.src} alt={ph.alt || ph.place} />
                )}
                <figcaption>
                  <span className="places-thread">
                    {ph.thread}
                    {many && ` · ${open.i + 1} of ${open.list.length}`}
                  </span>
                  <strong>{ph.place}</strong>
                  <span>{ph.note}</span>
                </figcaption>
              </figure>
              {many && (
                <>
                  <button type="button" className="lightbox-step is-prev" onClick={(e) => (e.stopPropagation(), step(-1))} aria-label="Previous photo">‹</button>
                  <button type="button" className="lightbox-step is-next" onClick={(e) => (e.stopPropagation(), step(1))} aria-label="Next photo">›</button>
                </>
              )}
              <button type="button" className="lightbox-close" onClick={() => setOpen(null)} aria-label="Close">
                ×
              </button>
            </div>,
            document.body
          );
        })()}
    </div>
  );
}
