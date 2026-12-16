"use client";

import ActivityCalendar from "./ActivityCalendar";
import CountUp, { fmt } from "./CountUp";

/* Token burn and commits, side by side. The headline numbers count up when
   the section comes into view. */
const claudeOf = (d) =>
  (d.claude ? d.claude.input + d.claude.output + d.claude.cacheWrite + d.claude.cacheRead : 0) + (d.claudeHistory?.tokens || 0);
const codexOf = (d) => (d.codex ? d.codex.tokens : 0);

export default function UsagePanel({ tokens, commits, updated, today }) {
  const days = Object.entries(tokens);
  const total = (d) => claudeOf(d) + codexOf(d);
  const all = days.reduce((s, [, d]) => s + total(d), 0);
  const claudeAll = days.reduce((s, [, d]) => s + claudeOf(d), 0);
  const codexAll = days.reduce((s, [, d]) => s + codexOf(d), 0);
  const cutoff = new Date(`${today}T00:00:00Z`);
  cutoff.setUTCDate(cutoff.getUTCDate() - 29);
  const month = days.filter(([d]) => d >= cutoff.toISOString().slice(0, 10)).reduce((s, [, d]) => s + total(d), 0);
  const tokenDays = Object.fromEntries(days.map(([day, d]) => [day, total(d)]));
  const split = Object.fromEntries(
    days.map(([day, d]) => [day, [
        claudeOf(d) && `Claude ${d.claudeHistory ? "~" : ""}${fmt(claudeOf(d))}`,
        codexOf(d) && `Codex ${fmt(codexOf(d))}`,
      ]
        .filter(Boolean)
        .join(", ")])
  );
  const commitTotal = commits ? Object.values(commits).reduce((a, b) => a + b, 0) : 0;
  const first = days[0]?.[0];
  const since = updated
    ? new Date(updated).toLocaleString("en-AU", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit", timeZone: "Australia/Melbourne" })
    : null;
  const firstMonth = first
    ? new Date(`${first}T00:00:00Z`).toLocaleDateString("en-AU", { month: "short", year: "numeric", timeZone: "UTC" })
    : null;

  return (
    <div className="usage">
      <dl className="usage-stats">
        <div>
          <dt>Tokens burned</dt>
          <dd><CountUp value={all} /></dd>
        </div>
        <div>
          <dt>Last 30 days</dt>
          <dd><CountUp value={month} /></dd>
        </div>
        <div>
          <dt>Claude</dt>
          <dd><CountUp value={claudeAll} /></dd>
        </div>
        <div>
          <dt>Codex (ChatGPT)</dt>
          <dd><CountUp value={codexAll} /></dd>
        </div>
        {commits && (
          <div>
            <dt>GitHub contributions, past year</dt>
            <dd><CountUp value={commitTotal} format={(n) => n.toLocaleString("en-AU")} /></dd>
          </div>
        )}
      </dl>

      <ActivityCalendar title="AI tokens, Claude and Codex" values={tokenDays} detail={split} end={today} format={fmt} unit="tokens" />
      {commits && (
        <ActivityCalendar
          title="GitHub contributions"
          values={commits}
          end={today}
          format={(n) => n.toLocaleString("en-AU")}
          unit="contributions"
        />
      )}

      <p className="usage-note">
        Every token Claude (Claude Code and the Claude desktop app) and Codex read or wrote for me,
        cached context included, across my personal and work accounts
        {firstMonth ? `, since ${firstMonth}` : ""}{since ? `. Last synced ${since}` : ""}. Codex threads count on the
        day they started. Before mid-November, Claude Code's daily numbers (marked ~) are its exact lifetime total spread
        over the days I used it. Contributions come from my public GitHub calendar.
      </p>

      <details className="usage-table">
        <summary>See the numbers as a table</summary>
        <table>
          <thead>
            <tr>
              <th scope="col">Day</th>
              <th scope="col">Claude</th>
              <th scope="col">Codex</th>
              <th scope="col">Total</th>
            </tr>
          </thead>
          <tbody>
            {days
              .slice()
              .reverse()
              .map(([day, d]) => (
                <tr key={day}>
                  <td>{day}</td>
                  <td>{claudeOf(d).toLocaleString("en-AU")}</td>
                  <td>{codexOf(d).toLocaleString("en-AU")}</td>
                  <td>{total(d).toLocaleString("en-AU")}</td>
                </tr>
              ))}
          </tbody>
        </table>
      </details>
    </div>
  );
}
