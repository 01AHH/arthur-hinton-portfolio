#!/usr/bin/env node
/* Pulls every activity from the Garmin Connect Personal API (all the way back
   to EXERCISE_FROM, 2010 by default) and saves totals to app/data/exercise.json:
   this year in full at the top level, and a `history` of every year, month
   and day underneath, for year-on-year comparisons.

   The API key never goes in this repo. Put it in
   ~/.config/garmin/connect-personal-api-key (the file Garmin's own client
   uses), or in the GARMIN_PERSONAL_API_KEY environment variable. It's sent
   only to Garmin, to swap for a 24-hour token, and never printed.

   Only totals are stored: per sport and per day. No routes, GPS, places,
   heart rate or activity names, so nothing in the file says where you were.

   Run it with `npm run exercise:sync`. */

import fs from "node:fs";
import path from "node:path";
import { apiKey, listActivities, token } from "./garmin.mjs";

const OUT = path.join(path.dirname(new URL(import.meta.url).pathname), "..", "app", "data", "exercise.json");
const year = Number(process.env.EXERCISE_YEAR) || new Date().getFullYear();
const FROM = process.env.EXERCISE_FROM || "2010-01-01";

// Garmin has hundreds of activity types; group them into the ones that matter
const SPORTS = [
  ["run", "Running", /running|trail_run|track_run|treadmill|ultra/],
  ["ride", "Cycling", /cycling|biking|ride|bike|spinning/],
  ["swim", "Swimming", /swim/],
  ["climb", "Climbing", /climb|boulder/],
  ["tennis", "Tennis", /tennis|padel|pickleball|squash|badminton/],
  ["ski", "Skiing & snowboarding", /ski|snowboard/],
  ["hike", "Hiking & walking", /hik|walk|mountaineering/],
  ["paddle", "Paddling", /paddl|kayak|canoe|rowing|surf/],
  ["strength", "Strength", /strength|weight|hiit|crossfit|yoga|pilates|cardio/],
];
const sportOf = (key = "") => SPORTS.find(([, , re]) => re.test(key))?.[0] || "other";

const everything = await listActivities(await token(apiKey()), FROM);
const dayOf = (a) => String(a.startTimeLocal || a.startTimeGMT || "").slice(0, 10);
const round = (n, p = 1) => Math.round(n * 10 ** p) / 10 ** p;
const unsorted = {}; // Garmin types that didn't match a sport, reported so SPORTS can learn them

/* Totals for one set of activities: per sport, per day, plus a few records. */
function summarise(acts) {
  const sports = {};
  const days = {};
  let longestRun = 0;
  let longestRide = 0;
  const startHours = Array(24).fill(0); // how many activities started in each hour of the day
  for (const a of acts) {
    const sport = sportOf(a.activityType?.typeKey);
    if (sport === "other") unsorted[a.activityType?.typeKey] = (unsorted[a.activityType?.typeKey] || 0) + 1;
    const s = (sports[sport] ??= { count: 0, km: 0, hours: 0, climbM: 0 });
    const km = (a.distance || 0) / 1000;
    const hours = (a.movingDuration || a.duration || 0) / 3600;
    s.count += 1;
    s.km += km;
    s.hours += hours;
    s.climbM += a.elevationGain || 0;
    if (sport === "run") longestRun = Math.max(longestRun, km);
    if (sport === "ride") longestRide = Math.max(longestRide, km);
    const hour = Number(String(a.startTimeLocal || "").slice(11, 13));
    if (Number.isInteger(hour) && String(a.startTimeLocal || "").length >= 13) startHours[hour] += 1;
    const day = dayOf(a);
    if (day) {
      const d = (days[day] ??= { minutes: 0, activities: 0 });
      d.minutes += hours * 60;
      d.activities += 1;
    }
  }
  for (const s of Object.values(sports)) {
    s.km = round(s.km);
    s.hours = round(s.hours);
    s.climbM = Math.round(s.climbM);
  }
  for (const d of Object.values(days)) d.minutes = Math.round(d.minutes);
  return {
    sports,
    days: Object.fromEntries(Object.entries(days).sort(([a], [b]) => a.localeCompare(b))),
    longestRunKm: round(longestRun),
    longestRideKm: round(longestRide),
    startHours,
  };
}

const groupBy = (key) =>
  everything.reduce((m, a) => {
    const k = key(a);
    if (k) (m[k] ??= []).push(a);
    return m;
  }, {});

const thisYear = summarise(everything.filter((a) => dayOf(a).startsWith(String(year))));

// every year, and every month, in small totals
const years = {};
for (const [y, acts] of Object.entries(groupBy((a) => dayOf(a).slice(0, 4)))) {
  const s = summarise(acts);
  years[y] = { sports: s.sports, longestRunKm: s.longestRunKm, longestRideKm: s.longestRideKm, activeDays: Object.keys(s.days).length };
}
const months = {};
for (const [m, acts] of Object.entries(groupBy((a) => dayOf(a).slice(0, 7)))) {
  const { sports } = summarise(acts);
  const pick = (k, f) => sports[k]?.[f] || 0;
  months[m] = {
    count: acts.length,
    hours: round(Object.values(sports).reduce((t, x) => t + x.hours, 0)),
    runKm: pick("run", "km"),
    rideKm: pick("ride", "km"),
  };
}
const allDays = summarise(everything).days;
const sorted = (o) => Object.fromEntries(Object.entries(o).sort(([a], [b]) => a.localeCompare(b)));

const labels = Object.fromEntries([...SPORTS.map(([k, l]) => [k, l]), ["other", "Other"]]);
fs.writeFileSync(
  OUT,
  JSON.stringify(
    {
      source: "Garmin Connect",
      year,
      updated: new Date().toISOString(),
      longestRunKm: thisYear.longestRunKm,
      longestRideKm: thisYear.longestRideKm,
      startHours: thisYear.startHours,
      labels,
      sports: thisYear.sports,
      days: thisYear.days,
      history: { years: sorted(years), months: sorted(months), days: allDays },
    },
    null,
    2
  ) + "\n"
);
if (Object.keys(unsorted).length) console.log("exercise: counted as Other:", unsorted);
console.log(
  `exercise: ${everything.length} activities since ${Object.keys(years).sort()[0]}; ${year} has ${Object.keys(thisYear.days).length} active days`
);
