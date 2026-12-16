"use client";

import { useCallback, useEffect, useRef, useState } from "react";

/* Level 4. One tool at a time, driven by scroll. The stage is pinned inside a
   tall track; each stretch of scrolling brings in the next tool, and the dots
   of the head behind it flow into that tool's icon, scrubbed by the scroll. The arrows, arrow
   keys and the index scroll the page to a tool, so scroll and buttons never
   disagree. Every tool is in the page for search engines; only the current
   one is shown. */
export default function ProjectStage({ items, children }) {
  const [i, setI] = useState(0);
  const n = items.length;
  const track = useRef(null);
  const current = useRef(0);

  // where in the track each tool sits
  const span = () => {
    const el = track.current;
    const top = el.getBoundingClientRect().top + window.scrollY;
    return { top, run: el.offsetHeight - window.innerHeight };
  };

  useEffect(() => {
    let raf = 0;
    const update = () => {
      raf = 0;
      const { top, run } = span();
      const p = run > 0 ? (window.scrollY - top) / run : 0;
      const f = Math.min(n - 0.0001, Math.max(0, p * n));
      const k = Math.floor(f);
      if (k !== current.current) {
        current.current = k;
        setI(k);
      }
      // the dots behind finish becoming tool k in the first half of its
      // stretch of scroll, then hold while you read
      const morph = k + Math.min(1, (f - k) / 0.5);
      window.__faceMorph = morph;
      window.dispatchEvent(new CustomEvent("face:morph", { detail: morph }));
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      cancelAnimationFrame(raf);
    };
  }, [n]);

  const go = useCallback(
    (k) => {
      const target = Math.min(n - 1, Math.max(0, k));
      const { top, run } = span();
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      window.scrollTo({ top: top + ((target + 0.5) / n) * run, behavior: reduce ? "auto" : "smooth" });
    },
    [n]
  );

  useEffect(() => {
    const onKey = (e) => {
      if (e.target.closest?.("input, textarea")) return;
      if (e.key === "ArrowRight") go(current.current + 1);
      if (e.key === "ArrowLeft") go(current.current - 1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [go]);

  const pad = (v) => String(v).padStart(2, "0");

  return (
    <div className="stage-track" ref={track} style={{ "--n": n }}>
    <div className="stage-sticky">
    {children}
    <div className="stage">
      <div className="stage-slides" aria-live="polite">
        {items.map((p, k) => (
          <article
            key={p.key}
            className={`slide ${k === i ? "is-on" : ""}`}
            aria-hidden={k !== i}
            inert={k !== i ? "" : undefined}
          >
            <div className="slide-top">
              {p.icon && <img className="slide-icon" src={p.icon} alt={`${p.name} icon`} width="72" height="72" />}
              <div>
                <p className="slide-meta">
                  {pad(k + 1)} / {pad(n)}
                  {p.language && <span> · {p.language}</span>}
                </p>
                <h2 className="slide-name">{p.name}</h2>
              </div>
            </div>
            <p className="slide-blurb">{p.blurb}</p>
            <p className="slide-links">
              <a href={p.url} target="_blank" rel="noopener noreferrer">
                Open on GitHub ↗
              </a>
              {p.homepage && (
                <a href={p.homepage} target="_blank" rel="noopener noreferrer">
                  Website ↗
                </a>
              )}
            </p>
          </article>
        ))}
      </div>

      <div className="stage-controls">
        <button type="button" onClick={() => go(i - 1)} disabled={i === 0} aria-label="Previous tool">
          ←
        </button>
        <span className="stage-count">
          {pad(i + 1)} / {pad(n)}
        </span>
        <button type="button" onClick={() => go(i + 1)} disabled={i === n - 1} aria-label="Next tool">
          →
        </button>
      </div>

      <nav className="stage-index" aria-label="All tools">
        <ol>
          {items.map((p, k) => (
            <li key={p.key}>
              <button
                type="button"
                className={k === i ? "is-on" : ""}
                onClick={() => go(k)}
                aria-current={k === i ? "true" : undefined}
              >
                {p.name}
              </button>
            </li>
          ))}
        </ol>
      </nav>

      <div className="stage-progress" aria-hidden="true">
        <span style={{ transform: `scaleX(${(i + 1) / n})` }} />
      </div>
    </div>
    </div>
    </div>
  );
}
