/* Shared by the Garmin sync scripts: finds the Personal API key, swaps it for
   a token and lists activities. The key is read from
   ~/.config/garmin/connect-personal-api-key (or GARMIN_PERSONAL_API_KEY),
   sent only to Garmin, and never printed. */

import fs from "node:fs";
import os from "node:os";
import path from "node:path";

export const BASE = (process.env.GARMIN_PERSONAL_API_BASE_URL || "https://personal.connectapi.garmin.com").replace(/\/$/, "");
const KEY_FILE = path.join(os.homedir(), ".config", "garmin", "connect-personal-api-key");

export function apiKey() {
  const fromEnv = process.env.GARMIN_PERSONAL_API_KEY?.trim();
  if (fromEnv) return fromEnv;
  try {
    const k = fs.readFileSync(KEY_FILE, "utf8").trim();
    if (k) return k;
  } catch {}
  console.error(`garmin: no key. Put it in ${KEY_FILE} or GARMIN_PERSONAL_API_KEY.`);
  process.exit(1);
}

export async function token(key) {
  const res = await fetch(`${BASE}/personalapitoken-service/personal-api/personal-api-key/token`, {
    method: "POST",
    headers: { Accept: "*/*", Authorization: `ApiKey ${key}` },
  });
  if (!res.ok) {
    console.error(`garmin: Garmin refused the key (HTTP ${res.status}). Check it hasn't expired.`);
    process.exit(1);
  }
  const text = (await res.text()).trim();
  // the token comes back as plain text; accept JSON too, in case that changes
  try {
    const j = JSON.parse(text);
    return j.access_token || j.accessToken || j.token || text;
  } catch {
    return text;
  }
}

/* Every activity between two dates, newest first, 100 at a time. */
export async function listActivities(bearer, from = "2010-01-01") {
  const all = [];
  const today = new Date().toISOString().slice(0, 10);
  for (let start = 0; ; start += 100) {
    const q = new URLSearchParams({ start, limit: 100, startDate: from, endDate: today });
    const res = await fetch(`${BASE}/activitylist-service/activities/search/activities?${q}`, {
      headers: { Accept: "application/json", Authorization: `Bearer ${bearer}` },
    });
    if (!res.ok) {
      console.error(`garmin: couldn't list activities (HTTP ${res.status}).`);
      process.exit(1);
    }
    const page = await res.json();
    if (!Array.isArray(page) || !page.length) break;
    all.push(...page);
    if (page.length < 100) break;
  }
  return all;
}
