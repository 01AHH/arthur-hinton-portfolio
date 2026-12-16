"use client";

import { geoMercator, geoPath } from "d3-geo";
import { useCallback, useEffect, useRef, useState } from "react";
import { feature } from "topojson-client";

/* Where I've trained: every GPS track from my Garmin, added up into ~30 m
   cells and drawn as light, brighter where I've been over and over. The data
   is made by `npm run heatmap:sync`, which trims the ends of every activity
   and leaves out the places I start from, so no route leads to a front door.

   Underneath sits a dimmed street map (Esri's Dark Gray Canvas tiles) so
   land, water and roads read at a glance; place names go on top, faint. If the tiles can't load, a plain coastline stands in.

   Drag to move, ⌘ (or Ctrl) and scroll to zoom, or use the buttons. */

const SPORTS = [
  ["all", "Everything"],
  ["run", "Running"],
  ["ride", "Riding"],
];
// dim orange → orange → pale gold → white, by how many times I've passed
const RAMP = ["#5a2410", "#9a3a12", "#d4520f", "#ff6b1a", "#ff9248", "#ffc07a", "#ffe6b8", "#fffaf0"];
const rad = Math.PI / 180;
// Garmin names places by suburb or council; a few read better shortened
const PLACE = { Wandsworth: "London", "Bath and North East Somerset": "Bath", "Plitvicka jezera": "Plitvice", Somewhere: "Off the map" };
const placeName = (n) => PLACE[n] || n;
const TILE = (layer, z, x, y) =>
  `https://services.arcgisonline.com/arcgis/rest/services/Canvas/${layer}/MapServer/tile/${z}/${y}/${x}`;
const mx = (lng) => lng * rad;
const my = (lat) => Math.log(Math.tan(Math.PI / 4 + (lat * rad) / 2));

export default function Heatmap({ compact = false }) {
  const wrap = useRef(null);
  const canvas = useRef(null);
  const [index, setIndex] = useState(null);
  const [region, setRegion] = useState(0);
  const [sport, setSport] = useState("all");
  const [size, setSize] = useState({ w: 800, h: 520 });
  const data = useRef(null); // { cells: [[x, y, run, ride, other]] } in mercator units
  const land = useRef(null);
  const tiles = useRef(new Map()); // url → Image, kept so panning back is instant
  const pending = useRef(0);
  const view = useRef({ cx: 0, cy: 0, k: 1 });
  const [, redraw] = useState(0);
  const [locked, setLocked] = useState(false);
  const [pw, setPw] = useState("");
  const [wrong, setWrong] = useState(false);
  const [busy, setBusy] = useState(false);

  // the data sits behind a password; a 401 means show the lock
  const loadIndex = () =>
    fetch("/api/heatmap/index.json")
      .then((r) => {
        setLocked(r.status === 401);
        return r.ok ? r.json() : null;
      })
      .then(setIndex)
      .catch(() => setIndex(null));

  const unlock = async (e) => {
    e.preventDefault();
    setBusy(true);
    setWrong(false);
    const r = await fetch("/api/heatmap/unlock", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password: pw }),
    }).catch(() => null);
    setBusy(false);
    if (r?.ok) {
      setPw("");
      // tell any other heatmap on the page (preview and full map) to load too
      window.dispatchEvent(new Event("heatmap:unlocked"));
    } else setWrong(true);
  };

  useEffect(() => {
    const on = () => loadIndex();
    window.addEventListener("heatmap:unlocked", on);
    return () => window.removeEventListener("heatmap:unlocked", on);
  }, []);

  useEffect(() => {
    loadIndex();
    fetch("/geo/countries-50m.json")
      .then((r) => r.json())
      .then((t) => (land.current = feature(t, t.objects.countries)))
      .catch(() => {});
  }, []);

  useEffect(() => {
    const el = wrap.current;
    if (!el) return;
    const ro = new ResizeObserver(() => {
      const w = el.clientWidth;
      setSize({ w, h: compact ? Math.round(Math.min(420, Math.max(300, w * 0.42))) : Math.round(Math.min(720, Math.max(420, w * 0.62))) });
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [index]);

  // fit the view to a region's box
  const fit = useCallback(
    (r) => {
      const [s, w, n, e] = r.box;
      const x0 = mx(w);
      const x1 = mx(e);
      const y0 = my(s);
      const y1 = my(n);
      view.current = {
        cx: (x0 + x1) / 2,
        cy: (y0 + y1) / 2,
        k: Math.min((size.w * 0.86) / Math.max(1e-6, x1 - x0), (size.h * 0.86) / Math.max(1e-6, y1 - y0)),
      };
    },
    [size]
  );

  // frame the busiest part: find the ~3 km square with the most activity,
  // then fit to the routes within ~12 km of it. A region can hold a few
  // separate clusters (a trip out of town); those are a drag or a zoom away.
  const fitCore = useCallback(() => {
    const d = data.current;
    if (!d?.cells.length) return;
    const BIN = 3000 / 6371000; // ~3 km in mercator units (near enough at these scales)
    const bins = new Map();
    for (const c of d.cells) {
      const key = `${Math.floor(c[0] / BIN)},${Math.floor(c[1] / BIN)}`;
      bins.set(key, (bins.get(key) || 0) + c[2] + c[3] + c[4]);
    }
    const [bx, by] = [...bins.entries()].reduce((m, e) => (e[1] > m[1] ? e : m))[0].split(",").map(Number);
    const cx0 = (bx + 0.5) * BIN;
    const cy0 = (by + 0.5) * BIN;
    const near = d.cells.filter((c) => Math.hypot(c[0] - cx0, c[1] - cy0) < BIN * 4);
    const xs = near.map((c) => c[0]).sort((m, n) => m - n);
    const ys = near.map((c) => c[1]).sort((m, n) => m - n);
    const q = (arr, p) => arr[Math.min(arr.length - 1, Math.max(0, Math.floor(p * (arr.length - 1))))];
    const x0 = q(xs, 0.02);
    const x1 = q(xs, 0.98);
    const y0 = q(ys, 0.02);
    const y1 = q(ys, 0.98);
    view.current = {
      cx: (x0 + x1) / 2,
      cy: (y0 + y1) / 2,
      k: Math.min((size.w * 0.88) / Math.max(1e-7, x1 - x0), (size.h * 0.88) / Math.max(1e-7, y1 - y0)),
    };
  }, [size]);

  useEffect(() => {
    if (!index?.regions?.[region]) return;
    const r = index.regions[region];
    data.current = null;
    fit(r);
    redraw((n) => n + 1);
    fetch(`/api/heatmap/${r.file}`)
      .then((res) => res.json())
      .then((d) => {
        data.current = {
          cells: d.cells.map(([i, j, a, b, c]) => [mx(j * d.cell), my(i * d.cell), a, b, c]),
          px: d.cell * rad, // one cell, in mercator units
        };
        fitCore();
        redraw((n) => n + 1);
      });
  }, [index, region, fit, fitCore]);

  const draw = useCallback(() => {
    const c = canvas.current;
    if (!c) return;
    const dpr = window.devicePixelRatio || 1;
    const { w, h } = size;
    c.width = w * dpr;
    c.height = h * dpr;
    const ctx = c.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = "#0d0c0b";
    ctx.fillRect(0, 0, w, h);
    const { cx, cy, k } = view.current;

    // the base map: plain coastline first (instant), then street-map tiles over it
    if (land.current) {
      const proj = geoMercator()
        .scale(k)
        .translate([w / 2 - cx * k, h / 2 + cy * k])
        .clipExtent([
          [-10, -10],
          [w + 10, h + 10],
        ]);
      const path = geoPath(proj, ctx);
      ctx.fillStyle = "#171615";
      ctx.strokeStyle = "#2a2826";
      ctx.lineWidth = 1;
      for (const f of land.current.features) {
        ctx.beginPath();
        path(f);
        ctx.fill();
        ctx.stroke();
      }
    }
    const drawTiles = (layer, alpha) => {
      // the zoom level whose tiles come out closest to 256 px at this scale
      const z = Math.max(0, Math.min(16, Math.round(Math.log2((k * 2 * Math.PI) / 256))));
      const n = 2 ** z;
      const span = (2 * Math.PI) / n; // one tile, in mercator units
      const tx0 = Math.floor((cx - w / 2 / k + Math.PI) / span);
      const tx1 = Math.floor((cx + w / 2 / k + Math.PI) / span);
      const ty0 = Math.floor((Math.PI - (cy + h / 2 / k)) / span);
      const ty1 = Math.floor((Math.PI - (cy - h / 2 / k)) / span);
      ctx.globalAlpha = alpha;
      for (let tx = tx0; tx <= tx1; tx++) {
        for (let ty = Math.max(0, ty0); ty <= Math.min(n - 1, ty1); ty++) {
          const url = TILE(layer, z, ((tx % n) + n) % n, ty);
          let img = tiles.current.get(url);
          if (!img) {
            img = new Image();
            img.onload = () => {
              // redraw once a batch of tiles has arrived, not once per tile
              cancelAnimationFrame(pending.current);
              pending.current = requestAnimationFrame(() => drawRef.current());
            };
            img.src = url;
            tiles.current.set(url, img);
          }
          if (!img.complete || !img.naturalWidth) continue;
          const sx = w / 2 + (tx * span - Math.PI - cx) * k;
          const sy = h / 2 - (Math.PI - ty * span - cy) * k;
          ctx.drawImage(img, sx, sy, span * k + 0.5, span * k + 0.5);
        }
      }
      ctx.globalAlpha = 1;
    };
    drawTiles("World_Dark_Gray_Base", 1);
    // pull it back a little, and warm it, so the routes stay the brightest thing
    ctx.fillStyle = "rgba(17, 13, 10, 0.38)";
    ctx.fillRect(0, 0, w, h);

    const d = data.current;
    if (!d) {
      drawTiles("World_Dark_Gray_Reference", 0.6);
      return;
    }
    const pick = sport === "run" ? (x) => x[2] : sport === "ride" ? (x) => x[3] : (x) => x[2] + x[3] + x[4];
    const cellPx = Math.max(1.4, d.px * k * 1.15);
    // bucket by brightness so each colour is set once, dim cells drawn first
    const buckets = RAMP.map(() => []);
    let max = 1;
    for (const cell of d.cells) max = Math.max(max, pick(cell));
    const top = Math.log(Math.max(max, 24) + 1);
    for (const cell of d.cells) {
      const v = pick(cell);
      if (!v) continue;
      const x = w / 2 + (cell[0] - cx) * k;
      const y = h / 2 - (cell[1] - cy) * k;
      if (x < -4 || y < -4 || x > w + 4 || y > h + 4) continue;
      const b = Math.min(RAMP.length - 1, Math.floor((Math.log(v + 1) / top) * RAMP.length));
      buckets[b].push(x, y);
    }
    ctx.globalCompositeOperation = "lighter";
    buckets.forEach((pts, b) => {
      ctx.fillStyle = RAMP[b];
      ctx.globalAlpha = 0.55 + 0.45 * (b / (RAMP.length - 1));
      for (let i = 0; i < pts.length; i += 2) ctx.fillRect(pts[i] - cellPx / 2, pts[i + 1] - cellPx / 2, cellPx, cellPx);
    });
    ctx.globalCompositeOperation = "source-over";
    ctx.globalAlpha = 1;
    drawTiles("World_Dark_Gray_Reference", 0.6);
  }, [size, sport]);
  const drawRef = useRef(draw);
  drawRef.current = draw;

  useEffect(draw);

  // drag to pan, ⌘/Ctrl + wheel to zoom towards the pointer
  useEffect(() => {
    const c = canvas.current;
    if (!c) return;
    let drag = null;
    const down = (e) => {
      drag = { x: e.clientX, y: e.clientY, ...view.current };
      c.setPointerCapture(e.pointerId);
    };
    const move = (e) => {
      if (!drag) return;
      view.current = { ...view.current, cx: drag.cx - (e.clientX - drag.x) / drag.k, cy: drag.cy + (e.clientY - drag.y) / drag.k };
      draw();
    };
    const up = () => (drag = null);
    const wheel = (e) => {
      if (!(e.metaKey || e.ctrlKey)) return;
      e.preventDefault();
      const r = c.getBoundingClientRect();
      zoomAt(Math.exp(-e.deltaY * 0.002), e.clientX - r.left, e.clientY - r.top);
    };
    c.addEventListener("pointerdown", down);
    c.addEventListener("pointermove", move);
    c.addEventListener("pointerup", up);
    c.addEventListener("wheel", wheel, { passive: false });
    return () => {
      c.removeEventListener("pointerdown", down);
      c.removeEventListener("pointermove", move);
      c.removeEventListener("pointerup", up);
      c.removeEventListener("wheel", wheel);
    };
  });

  const zoomAt = (f, px = size.w / 2, py = size.h / 2) => {
    const v = view.current;
    const k = Math.max(50, Math.min(4e6, v.k * f));
    // keep the point under the pointer where it is
    const wx = v.cx + (px - size.w / 2) / v.k;
    const wy = v.cy - (py - size.h / 2) / v.k;
    view.current = { k, cx: wx - (px - size.w / 2) / k, cy: wy + (py - size.h / 2) / k };
    draw();
  };

  if (locked) {
    return (
      <div className="hm hm-lock">
        <form onSubmit={unlock} className="hm-lock-card">
          <span className="hm-lock-icon" aria-hidden="true">
            <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.6">
              <rect x="5" y="11" width="14" height="9" rx="2" />
              <path d="M8 11V8a4 4 0 0 1 8 0v3" />
            </svg>
          </span>
          <p className="hm-lock-title">This map is private</p>
          <p className="hm-lock-sub">It shows where I train, so it&apos;s behind a password. Ask me for it.</p>
          <div className="hm-lock-row">
            <label className="sr-only" htmlFor={compact ? "hm-pw-preview" : "hm-pw"}>
              Password
            </label>
            <input
              id={compact ? "hm-pw-preview" : "hm-pw"}
              type="password"
              autoComplete="off"
              placeholder="Password"
              value={pw}
              onChange={(e) => setPw(e.target.value)}
              aria-invalid={wrong}
            />
            <button type="submit" className="lvl-btn" disabled={busy || !pw}>
              {busy ? "Checking…" : "Unlock"}
            </button>
          </div>
          {wrong && <p className="hm-lock-wrong" role="alert">That&apos;s not it. Try again.</p>}
        </form>
      </div>
    );
  }

  if (!index?.regions?.length) {
    return <p className="lvl-soft">The heatmap appears after the first `npm run heatmap:sync`.</p>;
  }

  return (
    <div className="hm" ref={wrap}>
      {!compact && (
      <div className="hm-bar">
        <div className="hm-where">
          <div className="ex-seg" role="tablist" aria-label="Where">
            {index.regions.slice(0, 6).map((r, k) => (
              <button key={r.file} type="button" role="tab" aria-selected={k === region} onClick={() => setRegion(k)}>
                {placeName(r.name)}
              </button>
            ))}
          </div>
          {index.regions.length > 6 && (
            <select
              className="hm-more-places"
              aria-label="More places"
              value={region >= 6 ? region : ""}
              onChange={(e) => setRegion(Number(e.target.value))}
            >
              <option value="" disabled>
                {index.regions.length - 6} more places
              </option>
              {index.regions.slice(6).map((r, k) => (
                <option key={r.file} value={k + 6}>
                  {placeName(r.name)}
                </option>
              ))}
            </select>
          )}
        </div>
        <div className="ex-seg" role="tablist" aria-label="Sport">
          {SPORTS.map(([k, l]) => (
            <button key={k} type="button" role="tab" aria-selected={k === sport} onClick={() => setSport(k)}>
              {l}
            </button>
          ))}
        </div>
      </div>
      )}
      <div className="hm-stage">
        <canvas
          ref={canvas}
          style={{ width: size.w, height: size.h }}
          role="img"
          aria-label={`Heatmap of everywhere I've trained around ${placeName(index.regions[region]?.name)}`}
        />
        <div className="hm-tools">
          <button type="button" onClick={() => zoomAt(1.6)} aria-label="Zoom in">+</button>
          <button type="button" onClick={() => zoomAt(1 / 1.6)} aria-label="Zoom out">−</button>
          <button
            type="button"
            onClick={() => {
              fitCore();
              draw();
            }}
          >
            Fit
          </button>
        </div>
        {!data.current && <span className="hm-loading lvl-mono">Loading tracks…</span>}
        <span className="hm-credit">Map: Esri, HERE, Garmin, © OpenStreetMap contributors</span>
      </div>
      {!compact && (
      <p className="usage-note">
        {index.activities.toLocaleString("en-AU")} GPS activities from my Garmin. Brighter means I&apos;ve been there more
        often. The first and last {index.trimMetres} m of every activity are cut, and the places I start from are left
        out. Drag to move, ⌘ and scroll to zoom.
      </p>
      )}
    </div>
  );
}
