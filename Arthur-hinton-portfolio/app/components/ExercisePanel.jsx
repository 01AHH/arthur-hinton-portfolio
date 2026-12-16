"use client";

import { useMemo, useState } from "react";
import ActivityCalendar from "./ActivityCalendar";
import CountUp from "./CountUp";

/* Training from Garmin, any year: headline numbers with the change on the
   year before, how the year built up month by month against every other
   year, year-by-year totals, time per sport and a calendar of active days. */

const km = (n) => `${Math.round(n).toLocaleString("en-AU")} km`;
const hrs = (n) => `${Math.round(n).toLocaleString("en-AU")} h`;
const num = (n) => Math.round(n).toLocaleString("en-AU");
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

const METRICS = {
  distance: { label: "Run + ride", unit: "km", of: (m) => m.runKm + m.rideKm, fmt: km },
  run: { label: "Running", unit: "km", of: (m) => m.runKm, fmt: km },
  ride: { label: "Cycling", unit: "km", of: (m) => m.rideKm, fmt: km },
  hours: { label: "Hours", unit: "h", of: (m) => m.hours, fmt: hrs },
  count: { label: "Activities", unit: "", of: (m) => m.count, fmt: num },
};

function totals(sports = {}) {
  const all = Object.values(sports);
  return {
    count: all.reduce((t, s) => t + s.count, 0),
    hours: all.reduce((t, s) => t + s.hours, 0),
    run: sports.run?.km || 0,
    ride: sports.ride?.km || 0,
  };
}

/* "▲ 12% vs 2025", or nothing when there's no year before to compare with. */
function Delta({ now, before, label }) {
  if (!before) return null;
  const pct = Math.round(((now - before) / before) * 100);
  const up = pct >= 0;
  return (
    <span className={`ex-delta ${up ? "is-up" : "is-down"}`} title={`${label}: ${num(before)}`}>
      {up ? "▲" : "▼"} {Math.abs(pct)}% <em>{label}</em>
    </span>
  );
}

/* Cumulative month by month, one line per year. The chosen year is orange,
   the year before it is the brightest grey, older years fade back. */
function OverTime({ history, year, current, thisMonth, metric, setMetric }) {
  const [hover, setHover] = useState(null);
  const M = METRICS[metric];
  const years = Object.keys(history.years).map(Number).sort();
  const series = years.map((y) => {
    let run = 0;
    const last = y === current ? thisMonth : 11;
    const pts = MONTHS.slice(0, last + 1).map((_, i) => {
      const m = history.months[`${y}-${String(i + 1).padStart(2, "0")}`];
      run += m ? M.of(m) : 0;
      return run;
    });
    return { y, pts };
  });
  // round the top of the scale up to a tidy number (1, 2 or 5 times a power of ten) so the ticks read cleanly
  const peak = Math.max(1, ...series.flatMap((s) => s.pts));
  const tens = 10 ** Math.floor(Math.log10(peak / 4));
  const stepSize = [1, 2, 5, 10].map((k) => k * tens).find((st) => st * 4 >= peak);
  const max = stepSize * 4;
  const W = 720;
  const H = 260;
  const L = 52;
  const R = 92;
  const T = 14;
  const B = 28;
  const x = (i) => L + (i / 11) * (W - L - R);
  const yv = (v) => T + (1 - v / max) * (H - T - B);
  const ticks = [0, 1, 2, 3, 4].map((k) => k * stepSize);
  const order = (s) => (s.y === year ? 3 : s.y === year - 1 ? 2 : 1);
  const tone = (s) =>
    s.y === year ? "var(--ex-accent)" : s.y === year - 1 ? "var(--ex-prev)" : `var(--ex-old)`;
  const labelled = series.filter((s) => s.y === year || s.y === year - 1);

  return (
    <figure className="ex-chart">
      <div className="ex-chart-head">
        <figcaption className="cal-title">How each year built up</figcaption>
        <div className="ex-seg" role="tablist" aria-label="Measure">
          {Object.entries(METRICS).map(([k, v]) => (
            <button key={k} type="button" role="tab" aria-selected={k === metric} onClick={() => setMetric(k)}>
              {v.label}
            </button>
          ))}
        </div>
      </div>
      <div className="ex-chart-box">
        <svg
          viewBox={`0 0 ${W} ${H}`}
          role="img"
          aria-label={`${M.label} added up month by month, one line for each year from ${years[0]} to ${years.at(-1)}`}
          onPointerMove={(e) => {
            const r = e.currentTarget.getBoundingClientRect();
            const px = ((e.clientX - r.left) / r.width) * W;
            setHover(Math.max(0, Math.min(11, Math.round(((px - L) / (W - L - R)) * 11))));
          }}
          onPointerLeave={() => setHover(null)}
        >
          {ticks.map((t) => (
            <g key={t}>
              <line x1={L} x2={W - R} y1={yv(t)} y2={yv(t)} className="ex-grid" />
              <text x={L - 8} y={yv(t) + 4} textAnchor="end" className="ex-axis">
                {t >= 1000 ? `${t / 1000}k` : t}
              </text>
            </g>
          ))}
          {MONTHS.map((m, i) => (
            <text key={m} x={x(i)} y={H - 8} textAnchor="middle" className="ex-axis">
              {m}
            </text>
          ))}
          {hover !== null && <line x1={x(hover)} x2={x(hover)} y1={T} y2={H - B} className="ex-cross" />}
          {series
            .slice()
            .sort((a, b) => order(a) - order(b))
            .map((s) => (
              <g key={s.y} style={{ "--o": s.y === year || s.y === year - 1 ? 1 : 0.35 + 0.5 * ((s.y - years[0]) / Math.max(1, years.length - 1)) }}>
                <polyline
                  points={s.pts.map((v, i) => `${x(i)},${yv(v)}`).join(" ")}
                  fill="none"
                  stroke={tone(s)}
                  strokeWidth={s.y === year ? 2.5 : 1.5}
                  strokeLinejoin="round"
                  strokeLinecap="round"
                  className="ex-line"
                />
                {hover !== null && s.pts[hover] !== undefined && (
                  <circle cx={x(hover)} cy={yv(s.pts[hover])} r={s.y === year ? 4.5 : 3} fill={tone(s)} className="ex-dot" />
                )}
              </g>
            ))}
          {/* name the two years that matter at the end of their lines */}
          {labelled.map((s) => {
            const i = s.pts.length - 1;
            return (
              <text key={s.y} x={x(i) + 8} y={yv(s.pts[i]) + 4} className={`ex-end ${s.y === year ? "is-on" : ""}`}>
                {s.y} · {M.fmt(s.pts[i])}
              </text>
            );
          })}
        </svg>
        {hover !== null && (
          <div className="ex-tip" style={{ left: `${(x(hover) / W) * 100}%` }}>
            <strong>By end of {MONTHS[hover]}</strong>
            {series
              .filter((s) => s.pts[hover] !== undefined)
              .sort((a, b) => b.y - a.y)
              .map((s) => (
                <span key={s.y} className={s.y === year ? "is-on" : ""}>
                  <i style={{ background: tone(s), opacity: s.y === year || s.y === year - 1 ? 1 : 0.5 }} />
                  {s.y}
                  <b>{M.fmt(s.pts[hover])}</b>
                </span>
              ))}
          </div>
        )}
      </div>
      <p className="ex-legend">
        <span><i style={{ background: "var(--ex-accent)" }} />{year}</span>
        {history.years[year - 1] && <span><i style={{ background: "var(--ex-prev)" }} />{year - 1}</span>}
        <span><i style={{ background: "var(--ex-old)", opacity: 0.6 }} />Earlier years</span>
      </p>
    </figure>
  );
}

/* One bar per year: running and cycling kilometres, side by side in one stack. */
function YearBars({ history, year, setYear }) {
  const rows = Object.entries(history.years)
    .map(([y, v]) => ({ y: Number(y), ...totals(v.sports), days: v.activeDays }))
    .sort((a, b) => b.y - a.y);
  const max = Math.max(...rows.map((r) => r.run + r.ride), 1);
  return (
    <figure className="ex-years">
      <figcaption className="cal-title">Year by year</figcaption>
      <p className="ex-legend">
        <span><i style={{ background: "var(--ex-accent)" }} />Running</span>
        <span><i style={{ background: "var(--ex-prev)" }} />Cycling</span>
      </p>
      <ul>
        {rows.map((r) => (
          <li key={r.y}>
            <button type="button" onClick={() => setYear(r.y)} className={r.y === year ? "is-on" : ""} aria-pressed={r.y === year}>
              <span className="ex-years-y">{r.y}</span>
              <span className="ex-years-track">
                <span className="ex-years-run" style={{ width: `${(r.run / max) * 100}%` }} title={`Running ${km(r.run)}`} />
                <span className="ex-years-ride" style={{ width: `${(r.ride / max) * 100}%` }} title={`Cycling ${km(r.ride)}`} />
              </span>
              <span className="ex-years-v">
                {km(r.run + r.ride)}
                <em>
                  {num(r.count)} activities · {r.days} days
                </em>
              </span>
            </button>
          </li>
        ))}
      </ul>
    </figure>
  );
}

export default function ExercisePanel({ data, today }) {
  const history = data.history || { years: { [data.year]: { sports: data.sports, longestRunKm: data.longestRunKm, activeDays: Object.keys(data.days).length } }, months: {}, days: data.days };
  const current = data.year;
  const thisMonth = Number(today.slice(5, 7)) - 1;
  const [year, setYear] = useState(current);
  const [metric, setMetric] = useState("distance");
  const allYears = Object.keys(history.years).map(Number).sort((a, b) => b - a);

  const y = history.years[year];
  const t = totals(y.sports);
  // compare like with like: this year so far against the same months last year
  const before = useMemo(() => {
    const prev = history.years[year - 1];
    if (!prev) return null;
    if (year !== current) return { ...totals(prev.sports), longest: prev.longestRunKm, label: `vs ${year - 1}` };
    const sum = (f) =>
      MONTHS.slice(0, thisMonth + 1).reduce((acc, _, i) => {
        const m = history.months[`${year - 1}-${String(i + 1).padStart(2, "0")}`];
        return acc + (m ? f(m) : 0);
      }, 0);
    return { count: sum((m) => m.count), hours: sum((m) => m.hours), run: sum((m) => m.runKm), ride: sum((m) => m.rideKm), longest: null, label: `vs this time in ${year - 1}` };
  }, [history, year, current, thisMonth]);

  const sports = Object.entries(y.sports).sort(([, a], [, b]) => b.hours - a.hours);
  const most = Math.max(...sports.map(([, s]) => s.hours), 1);
  const dayValues = Object.fromEntries(
    Object.entries(history.days)
      .filter(([d]) => d.startsWith(String(year)))
      .map(([d, v]) => [d, v.minutes])
  );
  const detail = Object.fromEntries(
    Object.entries(history.days)
      .filter(([d]) => d.startsWith(String(year)))
      .map(([d, v]) => [d, `${v.activities} activit${v.activities === 1 ? "y" : "ies"}`])
  );
  const since = data.updated
    ? new Date(data.updated).toLocaleDateString("en-AU", { day: "numeric", month: "short", timeZone: "Australia/Melbourne" })
    : null;

  return (
    <div className="usage">
      {allYears.length > 1 && (
        <div className="ex-tabs" role="tablist" aria-label="Year">
          {allYears.map((yy) => (
            <button key={yy} type="button" role="tab" aria-selected={yy === year} onClick={() => setYear(yy)}>
              {yy}
            </button>
          ))}
        </div>
      )}

      <dl className="usage-stats">
        <div>
          <dt>Activities in {year}{year === current ? " so far" : ""}</dt>
          <dd><CountUp key={`c${year}`} value={t.count} format={num} /></dd>
          <Delta now={t.count} before={before?.count} label={before?.label} />
        </div>
        <div>
          <dt>Hours moving</dt>
          <dd><CountUp key={`h${year}`} value={Math.round(t.hours)} format={num} /></dd>
          <Delta now={t.hours} before={before?.hours} label={before?.label} />
        </div>
        <div>
          <dt>Run</dt>
          <dd><CountUp key={`r${year}`} value={Math.round(t.run)} format={km} /></dd>
          <Delta now={t.run} before={before?.run} label={before?.label} />
        </div>
        <div>
          <dt>Ridden</dt>
          <dd><CountUp key={`b${year}`} value={Math.round(t.ride)} format={km} /></dd>
          <Delta now={t.ride} before={before?.ride} label={before?.label} />
        </div>
        <div>
          <dt>Longest run</dt>
          <dd><CountUp key={`l${year}`} value={Math.round(y.longestRunKm || 0)} format={km} /></dd>
          {before?.longest ? <Delta now={y.longestRunKm} before={before.longest} label={before.label} /> : null}
        </div>
      </dl>

      {Object.keys(history.months).length > 0 && (
        <OverTime history={history} year={year} current={current} thisMonth={thisMonth} metric={metric} setMetric={setMetric} />
      )}

      <div className="ex-two">
        {allYears.length > 1 && <YearBars history={history} year={year} setYear={setYear} />}
        <figure className="sport-bars">
          <figcaption className="cal-title">Time per sport in {year}</figcaption>
          <ul>
            {sports.map(([key, s]) => (
              <li key={key}>
                <span className="sport-name">{data.labels[key] || key}</span>
                <span className="sport-track" aria-hidden="true">
                  <span style={{ width: `${(s.hours / most) * 100}%` }} />
                </span>
                <span className="sport-value">
                  {hrs(s.hours)}
                  <em>
                    {s.count} session{s.count === 1 ? "" : "s"}
                    {s.km ? ` · ${km(s.km)}` : ""}
                  </em>
                </span>
              </li>
            ))}
          </ul>
        </figure>
      </div>

      <ActivityCalendar
        key={year}
        title={`Days I trained in ${year}`}
        values={dayValues}
        detail={detail}
        end={year === current ? today : `${year}-12-31`}
        format={(n) => `${n.toLocaleString("en-AU")} minutes`}
        unit="moving"
      />

      <p className="usage-note">
        From my Garmin, every activity since {allYears.at(-1)}{since ? `, last synced ${since}` : ""}. This year is compared with
        the same months last year. Totals only: no routes or places.
      </p>
    </div>
  );
}
