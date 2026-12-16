"use client";

import { useEffect, useRef } from "react";

/* Level 3. A magazine contents page. Rows rise in as you reach them, and a
   round "Read" disc trails the cursor while you're over an essay. */
export default function WritingList({ items }) {
  const list = useRef(null);
  const disc = useRef(null);

  useEffect(() => {
    const el = list.current;
    const d = disc.current;
    const rows = [...el.querySelectorAll(".essay")];

    const io = new IntersectionObserver(
      (entries) =>
        entries.forEach((e) => {
          if (e.isIntersecting) {
            e.target.classList.add("is-in");
            io.unobserve(e.target);
          }
        }),
      { rootMargin: "0px 0px -10% 0px" }
    );
    rows.forEach((r) => io.observe(r));

    if (!window.matchMedia("(hover: hover)").matches) return () => io.disconnect();

    let x = 0, y = 0, cx = 0, cy = 0, raf = 0, on = false;
    const loop = () => {
      cx += (x - cx) * 0.18;
      cy += (y - cy) * 0.18;
      d.style.transform = `translate(${cx}px, ${cy}px) translate(-50%, -50%) scale(${on ? 1 : 0})`;
      raf = requestAnimationFrame(loop);
    };
    const move = (e) => {
      x = e.clientX;
      y = e.clientY;
      on = !!e.target.closest(".essay");
    };
    const leave = () => (on = false);
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerleave", leave);
    loop();
    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerleave", leave);
    };
  }, []);

  return (
    <>
      <ol ref={list} className="essays">
        {items.map((w, i) => (
          <li key={w.url} className="essay" style={{ "--d": `${i * 70}ms` }}>
            <a href={w.url}>
              <span className="essay-no">No. {String(i + 1).padStart(2, "0")}</span>
              <span className="essay-title">{w.title}</span>
              <span className="essay-date">{w.date}</span>
            </a>
          </li>
        ))}
      </ol>
      <div ref={disc} className="read-disc" aria-hidden="true">
        Read →
      </div>
    </>
  );
}
