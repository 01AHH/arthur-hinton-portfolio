"use client";

import { useState } from "react";

/* A year of days as a grid of squares, like GitHub's contribution graph:
   one column per week, Sunday at the top, darker for more. Hover (or focus)
   a square for its exact number. */
// colours come from --cal-0 … --cal-4, so a dark section can bring its own ramp
const LEVELS = [0, 1, 2, 3, 4].map((n) => `var(--cal-${n})`);
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

const iso = (d) => d.toISOString().slice(0, 10);

export default function ActivityCalendar({ title, values, end, format, unit, detail = {} }) {
  const [tip, setTip] = useState(null);

  // 53 weeks back from the week that holds `end`
  const last = new Date(`${end}T00:00:00Z`);
  const start = new Date(last);
  start.setUTCDate(start.getUTCDate() - last.getUTCDay() - 52 * 7);
  const weeks = [];
  for (let d = new Date(start); d <= last; d.setUTCDate(d.getUTCDate() + 1)) {
    if (d.getUTCDay() === 0) weeks.push([]);
    weeks[weeks.length - 1].push(iso(d));
  }

  // levels split the active days into four even groups, so one huge day
  // doesn't wash every other day out
  const active = Object.entries(values)
    .filter(([d, v]) => v > 0 && d >= iso(start) && d <= end)
    .map(([, v]) => v)
    .sort((a, b) => a - b);
  const cut = [0.25, 0.5, 0.75].map((q) => active[Math.floor(q * (active.length - 1))] ?? 0);
  const level = (v) => (!v ? 0 : v <= cut[0] ? 1 : v <= cut[1] ? 2 : v <= cut[2] ? 3 : 4);

  const label = (d) => {
    const v = values[d] || 0;
    const when = new Date(`${d}T00:00:00Z`).toLocaleDateString("en-AU", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
    return `${v ? format(v) : "No"} ${unit} on ${when}${detail[d] ? ` (${detail[d]})` : ""}`;
  };

  const C = 11;
  const G = 3;
  return (
    <figure className="cal">
      <figcaption className="cal-title">{title}</figcaption>
      <div className="cal-scroll">
        <svg
          width={weeks.length * (C + G) + 26}
          height={7 * (C + G) + 18}
          role="img"
          aria-label={`${title}, by day for the last year`}
          onMouseLeave={() => setTip(null)}
        >
          {weeks.map((w, i) => {
            const first = w.find((d) => d.endsWith("-01") || d.slice(8) <= "07");
            const showMonth = w[0] && Number(w[0].slice(8)) <= 7;
            return showMonth && first ? (
              <text key={`m${i}`} x={26 + i * (C + G)} y={9} className="cal-month">
                {MONTHS[Number(w[0].slice(5, 7)) - 1]}
              </text>
            ) : null;
          })}
          {["Mon", "Wed", "Fri"].map((d, i) => (
            <text key={d} x={0} y={18 + (i * 2 + 1) * (C + G) + 9} className="cal-month">
              {d}
            </text>
          ))}
          {weeks.map((w, i) =>
            w.map((d) => {
              const row = new Date(`${d}T00:00:00Z`).getUTCDay();
              const x = 26 + i * (C + G);
              const y = 18 + row * (C + G);
              return (
                <rect
                  key={d}
                  x={x}
                  y={y}
                  width={C}
                  height={C}
                  rx={2}
                  style={{ fill: LEVELS[level(values[d])] }}
                  tabIndex={values[d] ? 0 : -1}
                  aria-label={label(d)}
                  onMouseEnter={() => setTip({ x: x + C / 2, y, text: label(d) })}
                  onFocus={() => setTip({ x: x + C / 2, y, text: label(d) })}
                  onBlur={() => setTip(null)}
                />
              );
            })
          )}
        </svg>
        {tip && (
          <span
            className="cal-tip"
            style={{
              left: tip.x,
              top: tip.y + 30,
              // near the edges, open inwards so the scroll box doesn't clip it
              translate: `${tip.x < 90 ? "-12px" : tip.x > weeks.length * (C + G) - 70 ? "calc(-100% + 12px)" : "-50%"} calc(-100% - 6px)`,
            }}
          >
            {tip.text}
          </span>
        )}
      </div>
      <div className="cal-legend" aria-hidden="true">
        Less
        {LEVELS.map((c) => (
          <i key={c} style={{ background: c }} />
        ))}
        More
      </div>
    </figure>
  );
}
