"use client";

import { useEffect, useRef } from "react";

/* A year of days as a field of dots, read like a page: left to right, top to
   bottom, one dot a day, brighter orange for a bigger day. It sweeps in from the left when it
   scrolls into view, then a few dots keep glinting. */
export default function DotMatrix({ values = {}, end, label }) {
  const ref = useRef(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas.getContext("2d");
    const last = new Date(`${end}T00:00:00Z`);
    const start = new Date(last);
    start.setUTCDate(start.getUTCDate() - 52 * 7 - last.getUTCDay());
    const days = [];
    for (let d = new Date(start); d <= last; d.setUTCDate(d.getUTCDate() + 1)) days.push(values[d.toISOString().slice(0, 10)] || 0);
    const active = days.filter(Boolean).sort((a, b) => a - b);
    const q = (p) => active[Math.floor(p * (active.length - 1))] || 1;
    const cuts = [q(0.25), q(0.5), q(0.75)];
    const level = (v) => (v <= 0 ? 0 : v <= cuts[0] ? 1 : v <= cuts[1] ? 2 : v <= cuts[2] ? 3 : 4);
    const ALPHA = [0.09, 0.3, 0.52, 0.76, 1];
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const COLS = 21;
    const ROWS = Math.ceil(days.length / COLS);
    let w = 0;
    let h = 0;
    let cell = 0;
    const size = () => {
      const dpr = window.devicePixelRatio || 1;
      w = canvas.clientWidth;
      cell = w / COLS;
      h = cell * ROWS;
      canvas.height = h * dpr;
      canvas.width = w * dpr;
      canvas.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    size();

    let shown = reduce ? ROWS : 0;
    let raf;
    let started = false;
    const draw = (now) => {
      ctx.clearRect(0, 0, w, h);
      days.forEach((v, k) => {
        const col = k % COLS;
        const row = Math.floor(k / COLS);
        if (row > shown) return;
        const lv = level(v);
        // the odd dot glints
        const glint = lv > 0 && !reduce ? 0.18 * Math.max(0, Math.sin(now / 700 + k * 1.7)) ** 12 : 0;
        ctx.fillStyle = lv === 0 ? `rgba(255,255,255,${ALPHA[0]})` : `rgba(255,107,26,${Math.min(1, ALPHA[lv] + glint)})`;
        ctx.beginPath();
        ctx.arc(col * cell + cell / 2, row * cell + cell / 2, cell * 0.3, 0, Math.PI * 2);
        ctx.fill();
      });
    };
    const loop = (now) => {
      if (shown < ROWS) shown += 0.4;
      draw(now);
      raf = requestAnimationFrame(loop);
    };
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting && !started) {
        started = true;
        raf = requestAnimationFrame(loop);
      }
    });
    io.observe(canvas);
    draw(0);
    window.addEventListener("resize", size);
    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", size);
    };
  }, [values, end]);

  return <canvas ref={ref} className="lvl-dots" role="img" aria-label={label} />;
}
