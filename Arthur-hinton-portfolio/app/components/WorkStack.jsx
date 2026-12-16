"use client";

import { useEffect, useRef } from "react";

/* Level 2. The companies as physical cards. Each one lies back on the table
   and stands up as it scrolls in, then gets pushed back into the deck when
   the next one arrives. The card under the cursor leans towards it. */
export default function WorkStack({ children }) {
  const root = useRef(null);

  useEffect(() => {
    const el = root.current;
    const wraps = [...el.querySelectorAll(".slab-wrap")];
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) {
      wraps.forEach((w) => w.style.setProperty("--in", 1));
      return;
    }

    let raf = 0;
    const update = () => {
      raf = 0;
      const vh = window.innerHeight;
      wraps.forEach((w, i) => {
        const r = w.getBoundingClientRect();
        // 0 when the card's top is at the bottom of the screen, 1 once it's well up
        const enter = Math.min(1, Math.max(0, (vh - r.top) / (vh * 0.6)));
        // how far the next card has slid over this one
        let cover = 0;
        const next = wraps[i + 1];
        if (next) {
          const nr = next.getBoundingClientRect();
          cover = Math.min(1, Math.max(0, 1 - (nr.top - r.top) / (vh * 0.75)));
        }
        w.style.setProperty("--in", enter.toFixed(3));
        w.style.setProperty("--cover", cover.toFixed(3));
      });
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);

    // lean towards the cursor
    const onMove = (e) => {
      const slab = e.target.closest?.(".slab");
      wraps.forEach((w) => {
        const s = w.querySelector(".slab");
        if (s !== slab) {
          s.style.setProperty("--tx", 0);
          s.style.setProperty("--ty", 0);
        }
      });
      if (!slab) return;
      const r = slab.getBoundingClientRect();
      slab.style.setProperty("--tx", (((e.clientX - r.left) / r.width) * 2 - 1).toFixed(3));
      slab.style.setProperty("--ty", (((e.clientY - r.top) / r.height) * 2 - 1).toFixed(3));
    };
    el.addEventListener("pointermove", onMove);
    el.addEventListener("pointerleave", () =>
      el.querySelectorAll(".slab").forEach((s) => {
        s.style.setProperty("--tx", 0);
        s.style.setProperty("--ty", 0);
      })
    );

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      el.removeEventListener("pointermove", onMove);
    };
  }, []);

  return (
    <div ref={root} className="slab-stack">
      {children}
    </div>
  );
}
