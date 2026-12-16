"use client";

import { useEffect, useRef, useState } from "react";

/* A numbered list down the left (01, 02, …) that switches the panel on the
   right. It moves itself along while it's on screen, with a line filling
   over the open item; choosing one by hand stops that. */
const STEP = 7000;

export default function Chapters({ items }) {
  const [i, setI] = useState(0);
  const [auto, setAuto] = useState(true);
  const [t, setT] = useState(0);
  const ref = useRef(null);
  const visible = useRef(false);

  useEffect(() => {
    const io = new IntersectionObserver(([e]) => (visible.current = e.isIntersecting), { threshold: 0.35 });
    io.observe(ref.current);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (!auto || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let raf;
    let last = performance.now();
    const step = (now) => {
      const dt = now - last;
      last = now;
      if (visible.current) {
        setT((x) => {
          if (x + dt / STEP >= 1) {
            setI((k) => (k + 1) % items.length);
            return 0;
          }
          return x + dt / STEP;
        });
      }
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [auto, items.length]);

  const pick = (k) => {
    setAuto(false);
    setT(1);
    setI(k);
  };

  return (
    <div className="lvl-chapters" ref={ref}>
      <ol className="lvl-chapter-list">
        {items.map((c, k) => (
          <li key={c.title} className={k === i ? "is-open" : ""}>
            <span className="lvl-chapter-line" aria-hidden="true">
              <i style={{ width: `${k === i ? (auto ? t : 1) * 100 : 0}%` }} />
            </span>
            <button type="button" onClick={() => pick(k)} aria-expanded={k === i}>
              <span className="lvl-chapter-n">{String(k + 1).padStart(2, "0")}</span>
              <span className="lvl-chapter-title">{c.title}</span>
            </button>
            <div className="lvl-chapter-body" hidden={k !== i}>
              <p>{c.text}</p>
              {c.cta && (
                <a href={c.cta.href} className="lvl-btn lvl-btn-light lvl-btn-sm">
                  {c.cta.label} <span aria-hidden="true">→</span>
                </a>
              )}
              {/* on narrow screens the panel sits under its own item */}
              <div className="lvl-chapter-panel-inline">{c.panel}</div>
            </div>
          </li>
        ))}
      </ol>
      <div className="lvl-chapter-stage" aria-hidden="false">
        {items.map((c, k) => (
          <div key={c.title} className={`lvl-chapter-panel ${k === i ? "is-on" : ""}`} aria-hidden={k !== i}>
            {c.panel}
          </div>
        ))}
      </div>
    </div>
  );
}
