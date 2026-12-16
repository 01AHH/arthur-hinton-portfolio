"use client";

import { useCallback, useEffect, useRef, useState } from "react";

/* My year, told as story cards in a pop-up: training, AI and building. Each card plays for a few seconds;
   tap the right side (or →) for the next, the left side (or ←) to go back,
   and press and hold (or space) to pause. */

const DURATION = 6500;
const n = (v) => Math.round(v).toLocaleString("en-AU");

/* Counts up from zero each time its card comes on screen. */
function Num({ to, active, suffix = "", decimals = 0 }) {
  const [v, setV] = useState(0);
  useEffect(() => {
    if (!active) return setV(0);
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return setV(to);
    let raf;
    const t0 = performance.now();
    const step = (now) => {
      const t = Math.min(1, (now - t0) / 1400);
      setV(to * (1 - Math.pow(1 - t, 4)));
      if (t < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [to, active]);
  const shown = decimals ? v.toFixed(decimals) : n(v);
  return (
    <span className="wr-num">
      {shown}
      {suffix}
    </span>
  );
}

const fmtBig = (v) =>
  v >= 1e9 ? `${(v / 1e9).toFixed(2)}B` : v >= 1e6 ? `${(v / 1e6).toFixed(1)}M` : n(v);

function cards(f, x) {
  const list = [];
  list.push({
    key: "intro",
    tone: "lime",
    body: () => (
      <>
        <p className="wr-kicker">Arthur Hinton</p>
        <h1 className="wr-huge">{f.year}</h1>
        <p className="wr-big">wrapped.</p>
        <p className="wr-small">A year of running, riding, building and burning through tokens. Tap through.</p>
      </>
    ),
  });
  list.push({
    key: "count",
    tone: "ink",
    body: (a) => (
      <>
        <p className="wr-kicker">This year I logged</p>
        <p className="wr-huge"><Num to={f.count} active={a} /></p>
        <p className="wr-big">activities</p>
        <p className="wr-small">
          on {n(f.activeDays)} different days. That's {f.activeShare}% of the year with my shoes, cleats or skis on.
        </p>
        <div className="wr-dots" aria-hidden="true">
          {Array.from({ length: Math.min(f.count, 400) }, (_, i) => (
            <i key={i} style={{ animationDelay: `${(i / f.count) * 1.4}s` }} />
          ))}
        </div>
      </>
    ),
  });
  list.push({
    key: "distance",
    tone: "paper",
    body: (a) => (
      <>
        <p className="wr-kicker">Under my own steam</p>
        <p className="wr-huge"><Num to={f.km} active={a} /><small>km</small></p>
        <p className="wr-small">
          That's {f.drive.word} the drive from Melbourne to {f.drive.to} ({n(f.drive.km)} km). On foot and on a bike.
        </p>
        <svg className="wr-route" viewBox="0 0 300 60" aria-hidden="true">
          <line x1="10" y1="40" x2="290" y2="40" className="wr-route-base" />
          <line
            x1="10"
            y1="40"
            x2={10 + 280 * Math.min(1, f.km / f.drive.km)}
            y2="40"
            className="wr-route-done"
          />
          <circle cx="10" cy="40" r="5" />
          <circle cx="290" cy="40" r="5" className="wr-route-end" />
          <text x="10" y="20">Melbourne</text>
          <text x="290" y="20" textAnchor="end">{f.drive.to}</text>
        </svg>
      </>
    ),
  });
  if (f.run)
    list.push({
      key: "run",
      tone: "lime",
      body: (a) => (
        <>
          <p className="wr-kicker">Running</p>
          <p className="wr-huge"><Num to={f.run.km} active={a} /><small>km</small></p>
          <ul className="wr-facts">
            <li><strong>{n(f.run.count)}</strong> runs</li>
            <li><strong>{f.run.avg} km</strong> on an average run</li>
            <li><strong>{f.run.longest} km</strong> on the longest one{f.run.longest >= 42.2 ? ". A marathon, at least" : ""}</li>
          </ul>
        </>
      ),
    });
  if (f.ride)
    list.push({
      key: "ride",
      tone: "ink",
      body: (a) => (
        <>
          <p className="wr-kicker">Riding</p>
          <p className="wr-huge"><Num to={f.ride.km} active={a} /><small>km</small></p>
          <ul className="wr-facts">
            <li><strong>{n(f.ride.count)}</strong> rides, more than any other sport</li>
            <li><strong>{f.ride.longest} km</strong> on the longest one</li>
            <li>Cycling is the new thing. Want to come for one?</li>
          </ul>
        </>
      ),
    });
  if (f.climb > 0)
    list.push({
      key: "climb",
      tone: "paper",
      body: (a) => (
        <>
          <p className="wr-kicker">Going up</p>
          <p className="wr-huge"><Num to={f.climb} active={a} /><small>m</small></p>
          <p className="wr-small">of climbing. That's Everest {f.everests} times over, from sea level.</p>
          <div className="wr-peaks" aria-hidden="true">
            {Array.from({ length: Math.ceil(f.everests) }, (_, i) => (
              <span
                key={i}
                style={{
                  "--fill": `${Math.min(1, f.everests - i) * 100}%`,
                  animationDelay: `${0.3 + i * 0.35}s`,
                }}
              />
            ))}
          </div>
        </>
      ),
    });
  list.push({
    key: "clock",
    tone: "ink",
    body: (a) => {
      const max = Math.max(...f.startHours, 1);
      return (
        <>
          <p className="wr-kicker">Time on the clock</p>
          <p className="wr-huge"><Num to={f.hours} active={a} /><small>hours</small></p>
          <p className="wr-small">
            moving, or {f.hoursAsDays} days straight. Most of it starts at <strong>{f.peakHour}</strong>, and {f.beforeNine}% of it
            before 9am.
          </p>
          <svg className="wr-clock" viewBox="-110 -110 220 220" role="img" aria-label="When my activities start, by hour of the day">
            <circle r="44" className="wr-clock-face" />
            {f.startHours.map((c, h) => {
              if (!c) return null;
              const ang = (h / 24) * Math.PI * 2 - Math.PI / 2;
              const len = 48 + (c / max) * 52;
              return (
                <line
                  key={h}
                  x1={Math.cos(ang) * 48}
                  y1={Math.sin(ang) * 48}
                  x2={Math.cos(ang) * len}
                  y2={Math.sin(ang) * len}
                  style={{ animationDelay: `${h * 0.04}s` }}
                >
                  <title>{`${c} started at ${h % 12 || 12}${h < 12 ? "am" : "pm"}`}</title>
                </line>
              );
            })}
            <text y="-26">12am</text>
            <text y="34">12pm</text>
            <text x="-30" y="4">6pm</text>
            <text x="30" y="4">6am</text>
          </svg>
        </>
      );
    },
  });
  list.push({
    key: "habits",
    tone: "lime",
    body: () => {
      const max = Math.max(...f.byWeekday, 1);
      const order = [1, 2, 3, 4, 5, 6, 0];
      const names = ["S", "M", "T", "W", "T", "F", "S"];
      return (
        <>
          <p className="wr-kicker">Creature of habit</p>
          <p className="wr-big">{f.favDay}s are my day.</p>
          <div className="wr-week" role="img" aria-label="Activities by day of the week">
            {order.map((d) => (
              <span key={d} style={{ "--h": `${(f.byWeekday[d] / max) * 100}%` }} className={d === f.byWeekday.indexOf(max) ? "is-top" : ""}>
                <b>{f.byWeekday[d]}</b>
                <i />
                <em>{names[d]}</em>
              </span>
            ))}
          </div>
          <ul className="wr-facts">
            <li><strong>{f.streak} days</strong> in a row, my longest streak</li>
            <li><strong>{f.busiestMonth}</strong> was my biggest month</li>
          </ul>
        </>
      );
    },
  });
  if (f.ski)
    list.push({
      key: "snow",
      tone: "snow",
      body: (a) => (
        <>
          <p className="wr-kicker">And when it snowed</p>
          <p className="wr-huge"><Num to={f.ski.days} active={a} /><small>days</small></p>
          <p className="wr-small">on skis, {n(f.ski.km)} km of runs. Mostly in Hakuba, Japan.</p>
          <div className="wr-flakes" aria-hidden="true">
            {Array.from({ length: 40 }, (_, i) => (
              <i key={i} style={{ left: `${(i * 37) % 100}%`, animationDelay: `${(i % 10) * 0.45}s`, animationDuration: `${4 + (i % 5)}s` }} />
            ))}
          </div>
        </>
      ),
    });
  if (x.tokens)
    list.push({
      key: "tokens",
      tone: "ink",
      body: (a) => (
        <>
          <p className="wr-kicker">Off the bike, I burned</p>
          <p className="wr-huge"><Num to={x.tokens.total / 1e9} decimals={2} active={a} /><small>B</small></p>
          <p className="wr-big">AI tokens</p>
          <div className="wr-split" aria-label="Split between Claude and Codex">
            <span style={{ flex: x.tokens.claude }}><b>Claude</b> {fmtBig(x.tokens.claude)}</span>
            <span style={{ flex: Math.max(x.tokens.codex, x.tokens.total * 0.14) }}><b>Codex</b> {fmtBig(x.tokens.codex)}</span>
          </div>
          <p className="wr-small">
            Across {n(x.tokens.activeDays)} days with Claude and Codex.
          </p>
        </>
      ),
    });
  if (x.tokens)
    list.push({
      key: "novels",
      tone: "lime",
      body: (a) => (
        <>
          <p className="wr-kicker">To put that in perspective</p>
          <p className="wr-huge"><Num to={x.tokens.novels} active={a} /></p>
          <p className="wr-big">novels' worth of text</p>
          <p className="wr-small">
            My biggest day was <strong>{x.tokens.topDay}</strong>: {fmtBig(x.tokens.topDayTokens)} tokens in a single day, most
            of it Claude re-reading the code we were working on.
          </p>
          <div className="wr-books" aria-hidden="true">
            {Array.from({ length: 36 }, (_, i) => (
              <i key={i} style={{ height: `${60 + ((i * 37) % 40)}%`, animationDelay: `${i * 0.03}s` }} />
            ))}
          </div>
        </>
      ),
    });
  if (x.projects)
    list.push({
      key: "projects",
      tone: "paper",
      body: (a) => (
        <>
          <p className="wr-kicker">What it went into</p>
          <p className="wr-huge"><Num to={x.projects.length} active={a} /></p>
          <p className="wr-big">projects I shipped to</p>
          <ul className="wr-projects">
            {x.projects.slice(0, 9).map((p, k) => (
              <li key={p.name} style={{ animationDelay: `${0.3 + k * 0.08}s` }}>
                {p.icon ? <img src={p.icon} alt="" width="40" height="40" /> : <span className="wr-noicon">{p.name[0]}</span>}
                <span>{p.name}</span>
              </li>
            ))}
          </ul>
          {x.projects.length > 9 && <p className="wr-small">and {x.projects.length - 9} more on GitHub.</p>}
        </>
      ),
    });
  if (x.commits)
    list.push({
      key: "commits",
      tone: "ink",
      body: (a) => (
        <>
          <p className="wr-kicker">On GitHub</p>
          <p className="wr-huge"><Num to={x.commits.total} active={a} /></p>
          <p className="wr-big">contributions</p>
          <ul className="wr-facts">
            <li><strong>{n(x.commits.days)} days</strong> with at least one</li>
            <li><strong>{x.commits.streak} days</strong> in a row, my longest streak</li>
            <li><strong>{x.commits.bestDayCount}</strong> on {x.commits.bestDay}, my busiest day</li>
          </ul>
        </>
      ),
    });
  list.push({
    key: "outro",
    tone: "ink",
    end: true,
    body: () => (
      <>
        <p className="wr-kicker">Next year</p>
        <p className="wr-big">More riding, more tennis, more bouldering.</p>
        <p className="wr-small">If you want to go for a ride, hit or climb sometime, HMU.</p>
        <div className="wr-actions">
          <a href="mailto:arthur.h.hinton@gmail.com" className="wr-btn">Say hi</a>
          <button type="button" className="wr-btn wr-btn-ghost" data-replay>Watch again</button>
          <button type="button" className="wr-btn wr-btn-ghost" data-close>Back to the site</button>
        </div>
      </>
    ),
  });
  return list;
}

export default function Wrapped({ facts, extras, onClose }) {
  const list = cards(facts, extras);
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  const [t, setT] = useState(0); // 0..1 through the current card
  const held = useRef(0);
  const dialog = useRef(null);

  const go = useCallback(
    (d) => {
      setT(0);
      setI((x) => Math.max(0, Math.min(list.length - 1, x + d)));
    },
    [list.length]
  );

  // the timer: fills the progress bar, then moves on (the last card stays)
  useEffect(() => {
    if (paused || list[i].end) return;
    let raf;
    let last = performance.now();
    const step = (now) => {
      const dt = now - last;
      last = now;
      setT((x) => {
        const nx = x + dt / DURATION;
        if (nx >= 1) {
          go(1);
          return 0;
        }
        return nx;
      });
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [i, paused, go, list]);

  useEffect(() => {
    const key = (e) => {
      if (e.key === "ArrowRight") go(1);
      else if (e.key === "ArrowLeft") go(-1);
      else if (e.key === "Escape") onClose();
      else if (e.key === " ") {
        e.preventDefault();
        setPaused((p) => !p);
      }
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [go, onClose]);

  // keep the page behind from scrolling, and give focus back when it closes
  useEffect(() => {
    const before = document.activeElement;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    dialog.current?.focus();
    return () => {
      document.body.style.overflow = overflow;
      before?.focus?.();
    };
  }, []);

  // press and hold pauses; a quick tap moves on or back by which half was tapped
  const down = () => {
    held.current = performance.now();
    setPaused(true);
  };
  const up = (e) => {
    const quick = performance.now() - held.current < 250;
    setPaused(false);
    if (e.target.closest("a, button")) {
      if (e.target.closest("[data-replay]")) {
        setT(0);
        setI(0);
      }
      if (e.target.closest("[data-close]")) onClose();
      return;
    }
    if (!quick) return;
    const r = e.currentTarget.getBoundingClientRect();
    go(e.clientX - r.left < r.width / 3 ? -1 : 1);
  };

  const card = list[i];
  return (
    <div className="wr-backdrop" onClick={onClose}>
    <div
      ref={dialog}
      tabIndex={-1}
      role="dialog"
      aria-modal="true"
      aria-label={`${facts.year}, wrapped`}
      className={`wr wr-${card.tone}`}
      onClick={(e) => e.stopPropagation()}
    >
      <div className="wr-bars" aria-hidden="true">
        {list.map((c, k) => (
          <span key={c.key}>
            <i style={{ width: `${k < i ? 100 : k === i ? (card.end ? 100 : t * 100) : 0}%` }} />
          </span>
        ))}
      </div>
      <div className="wr-top">
        <button type="button" className="wr-close" onClick={onClose} aria-label="Close">
          ×
        </button>
        <button type="button" className="wr-pause" onClick={() => setPaused((p) => !p)} aria-label={paused ? "Play" : "Pause"}>
          {paused ? "▶" : "❚❚"}
        </button>
      </div>
      <section
        key={card.key}
        className="wr-card"
        onPointerDown={down}
        onPointerUp={up}
        onPointerLeave={() => setPaused(false)}
        aria-live="polite"
        aria-label={`Card ${i + 1} of ${list.length}`}
      >
        {card.body(true)}
      </section>
      <p className="wr-hint" aria-hidden="true">
        Tap to skip · hold to pause · ← → keys
      </p>
    </div>
    </div>
  );
}
