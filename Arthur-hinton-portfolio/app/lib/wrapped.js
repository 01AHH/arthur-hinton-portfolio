/* Turns the Garmin totals into the facts for the Wrapped story. Everything is
   worked out from app/data/exercise.json, so a fresh sync updates the story. */

// road distances from Melbourne, roughly, for "that's like driving to…"
const DRIVES = [
  ["Geelong", 75],
  ["Ballarat", 115],
  ["Bendigo", 150],
  ["Canberra", 660],
  ["Adelaide", 730],
  ["Sydney", 880],
  ["Brisbane", 1670],
  ["Palm Cove", 2850],
  ["Perth", 3420],
  ["Darwin", 3750],
];
const EVEREST = 8849;
const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

const hourLabel = (h) => `${h % 12 || 12}${h < 12 ? "am" : "pm"}`;

export function wrappedFacts(ex) {
  const s = ex.sports;
  const pick = (k, f) => (s[k] ? s[k][f] : 0);
  // skiing goes downhill on a lift, so it doesn't count towards distance or climbing
  const moving = ["run", "ride", "hike", "swim", "climb", "tennis", "strength", "other"];
  const km = Math.round(moving.reduce((t, k) => t + pick(k, "km"), 0));
  const climb = Math.round(moving.reduce((t, k) => t + pick(k, "climbM"), 0));
  const hours = Math.round(Object.values(s).reduce((t, v) => t + v.hours, 0));
  const count = Object.values(s).reduce((t, v) => t + v.count, 0);

  const drive = DRIVES.reduce((best, d) => (Math.abs(d[1] - km) < Math.abs(best[1] - km) ? d : best));
  const driveWord = Math.abs(drive[1] - km) / drive[1] < 0.12 ? "about" : km > drive[1] ? "further than" : "most of";

  const days = Object.entries(ex.days);
  const byWeekday = Array(7).fill(0);
  const byMonth = Array(12).fill(0);
  for (const [d, v] of days) {
    const date = new Date(`${d}T00:00:00Z`);
    byWeekday[date.getUTCDay()] += v.activities;
    byMonth[date.getUTCMonth()] += v.minutes;
  }
  // longest run of days in a row with at least one activity
  let streak = 0;
  let run = 0;
  let prev = null;
  for (const [d] of days) {
    const t = Date.parse(`${d}T00:00:00Z`);
    run = prev !== null && t - prev === 864e5 ? run + 1 : 1;
    streak = Math.max(streak, run);
    prev = t;
  }
  const busiestMonth = byMonth.indexOf(Math.max(...byMonth));
  const favDay = byWeekday.indexOf(Math.max(...byWeekday));
  const hoursArr = ex.startHours || [];
  const peak = hoursArr.indexOf(Math.max(...hoursArr));
  const started = hoursArr.reduce((a, b) => a + b, 0) || 1;
  const beforeNine = Math.round((hoursArr.slice(0, 9).reduce((a, b) => a + b, 0) / started) * 100);

  const elapsed = Math.min(
    366,
    Math.floor((Date.parse(new Date().toISOString().slice(0, 10)) - Date.UTC(ex.year, 0, 1)) / 864e5) + 1
  );

  return {
    year: ex.year,
    count,
    activeDays: days.length,
    activeShare: Math.round((days.length / elapsed) * 100),
    km,
    drive: { to: drive[0], km: drive[1], word: driveWord },
    run: s.run && { km: Math.round(s.run.km), count: s.run.count, avg: Math.round((s.run.km / s.run.count) * 10) / 10, longest: ex.longestRunKm },
    ride: s.ride && { km: Math.round(s.ride.km), count: s.ride.count, longest: ex.longestRideKm },
    ski: s.ski && { days: s.ski.count, km: Math.round(s.ski.km) },
    climb,
    everests: Math.round((climb / EVEREST) * 10) / 10,
    hours,
    hoursAsDays: Math.round((hours / 24) * 10) / 10,
    favDay: DAYS[favDay],
    byWeekday,
    busiestMonth: MONTHS[busiestMonth],
    streak,
    peakHour: hourLabel(peak),
    beforeNine,
    startHours: hoursArr,
  };
}

/* The non-exercise side of the year: AI tokens, projects and GitHub. */
export function wrappedExtras({ usage, projects, commits, year }) {
  const inYear = ([d]) => d.startsWith(String(year));
  const tokenDays = Object.entries(usage.days)
    .filter(inYear)
    .map(([d, v]) => {
      const claude =
        (v.claude ? v.claude.input + v.claude.output + v.claude.cacheWrite + v.claude.cacheRead : 0) + (v.claudeHistory?.tokens || 0);
      const codex = v.codex?.tokens || 0;
      return [d, claude, codex, Boolean(v.claudeHistory)];
    });
  const claude = tokenDays.reduce((t, d) => t + d[1], 0);
  const codex = tokenDays.reduce((t, d) => t + d[2], 0);
  const total = claude + codex;
  // the biggest day only counts days with exact numbers, not ones spread from the lifetime total
  const top = tokenDays.filter((d) => !d[3]).reduce((b, d) => (d[1] + d[2] > b[1] + b[2] ? d : b), ["", 0, 0]);

  const shipped = (projects || []).filter((p) => p.updated && p.updated.startsWith(String(year)));

  let commitTotal = 0;
  let commitDays = 0;
  let streak = 0;
  let bestStreak = 0;
  let bestDay = ["", 0];
  for (const [d, c] of Object.entries(commits || {}).sort(([a], [b]) => a.localeCompare(b))) {
    if (!d.startsWith(String(year))) continue;
    commitTotal += c;
    if (c > 0) commitDays += 1;
    streak = c > 0 ? streak + 1 : 0;
    bestStreak = Math.max(bestStreak, streak);
    if (c > bestDay[1]) bestDay = [d, c];
  }

  const dayName = (d) =>
    d ? new Date(`${d}T00:00:00Z`).toLocaleDateString("en-AU", { day: "numeric", month: "long", timeZone: "UTC" }) : null;

  return {
    tokens: total
      ? {
          total,
          claude,
          codex,
          activeDays: tokenDays.filter((d) => d[1] + d[2] > 0).length,
          topDay: dayName(top[0]),
          topDayTokens: top[1] + top[2],
          // roughly 0.75 words a token, and about 90,000 words in a novel
          novels: Math.round((total * 0.75) / 90000),
        }
      : null,
    projects: shipped.length
      ? shipped.map((p) => ({ name: p.name, icon: p.icon, language: p.language, url: p.url }))
      : null,
    commits: commits && commitTotal
      ? { total: commitTotal, days: commitDays, streak: bestStreak, bestDay: dayName(bestDay[0]), bestDayCount: bestDay[1] }
      : null,
  };
}
