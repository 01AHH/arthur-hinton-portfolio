#!/usr/bin/env node
/* Builds a heatmap of where I've trained from my Garmin GPS tracks, for the
   homepage, and saves it to private/heatmap/ (served behind a password).

   1. Lists every activity and keeps the ones with GPS.
   2. Downloads each one's original .fit file once, into a cache outside the
      repo (~/.cache/arthur-portfolio/garmin-fit), so later runs only fetch
      new activities.
   3. Reads the GPS points out of each file (a small FIT decoder below).
   4. Privacy, like Strava's privacy zones: the first and last 400 m of every
      activity are cut off, and nothing is kept within 500 m of any place I
      start from often (home, work). Those places are never written out.
   5. Adds the tracks up on a grid of ~30 m cells: each cell counts how many
      activities passed through it, split into run / ride / other.

   Only those counts are saved. No timestamps, no single route, no activity
   names. Run it with `npm run heatmap:sync`. HEATMAP_CACHE_ONLY=1 skips
   downloading and builds from whatever is already cached. */

import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { BASE, apiKey, listActivities, token } from "./garmin.mjs";

const ROOT = path.join(path.dirname(new URL(import.meta.url).pathname), "..");
// not public/: the page fetches it through /api/heatmap, which checks the password
const OUT_DIR = path.join(ROOT, "private", "heatmap");
const CACHE = path.join(os.homedir(), ".cache", "arthur-portfolio", "garmin-fit");
const CELL = 0.0003; // degrees of latitude, about 33 m
const TRIM_M = 400; // cut from each end of every activity
const ZONE_M = 500; // radius of each privacy zone
const ZONE_MIN_STARTS = 8; // a place I've started from this often gets a zone

// ---------------- a small FIT decoder: just the GPS points ----------------
const SEMI = 180 / 2 ** 31;
function readFitPoints(buf) {
  const headerSize = buf[0];
  const dataSize = buf.readUInt32LE(4);
  if (buf.toString("ascii", 8, 12) !== ".FIT") return [];
  const end = headerSize + dataSize;
  const defs = {};
  const pts = [];
  let i = headerSize;
  while (i < end) {
    const h = buf[i++];
    if (h & 0x80) {
      // compressed-timestamp data message
      const def = defs[(h >> 5) & 0x3];
      if (!def) return pts;
      i = readData(def, i);
      continue;
    }
    const local = h & 0x0f;
    if (h & 0x40) {
      // definition message
      const little = buf[i + 1] === 0;
      const global = little ? buf.readUInt16LE(i + 2) : buf.readUInt16BE(i + 2);
      const n = buf[i + 4];
      i += 5;
      const fields = [];
      for (let k = 0; k < n; k++, i += 3) fields.push({ num: buf[i], size: buf[i + 1] });
      let devSize = 0;
      if (h & 0x20) {
        const nd = buf[i++];
        for (let k = 0; k < nd; k++, i += 3) devSize += buf[i + 1];
      }
      defs[local] = { little, global, fields, devSize };
    } else {
      const def = defs[local];
      if (!def) return pts;
      i = readData(def, i);
    }
  }
  return pts;

  function readData(def, at) {
    let lat = null;
    let lng = null;
    let o = at;
    for (const f of def.fields) {
      if (def.global === 20 && (f.num === 0 || f.num === 1) && f.size === 4) {
        const v = def.little ? buf.readInt32LE(o) : buf.readInt32BE(o);
        if (v !== 0x7fffffff) f.num === 0 ? (lat = v * SEMI) : (lng = v * SEMI);
      }
      o += f.size;
    }
    o += def.devSize;
    if (lat !== null && lng !== null) pts.push([lat, lng]);
    return o;
  }
}

// ---------------- geometry ----------------
const R = 6371000;
const rad = Math.PI / 180;
function metres(a, b) {
  const dLat = (b[0] - a[0]) * rad;
  const dLng = (b[1] - a[1]) * rad;
  const x = Math.sin(dLat / 2) ** 2 + Math.cos(a[0] * rad) * Math.cos(b[0] * rad) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(x));
}
function trimEnds(pts, m) {
  let a = 0;
  for (let d = 0; a < pts.length - 1 && d < m; a++) d += metres(pts[a], pts[a + 1]);
  let b = pts.length - 1;
  for (let d = 0; b > a && d < m; b--) d += metres(pts[b], pts[b - 1]);
  return pts.slice(a, b + 1);
}

// ---------------- 1. which activities ----------------
const bearer = await token(apiKey());
const all = await listActivities(bearer);
const gps = all.filter((a) => a.startLatitude != null && a.startLongitude != null && (a.distance || 0) > 1000);
const sportOf = (k = "") => (/run|treadmill/.test(k) ? 0 : /cycl|bik|ride/.test(k) ? 1 : 2);
console.log(`heatmap: ${gps.length} of ${all.length} activities have GPS`);

// ---------------- 2. download what isn't cached ----------------
fs.mkdirSync(CACHE, { recursive: true });
const missing = process.env.HEATMAP_CACHE_ONLY
  ? []
  : gps.filter((a) => !fs.existsSync(path.join(CACHE, `${a.activityId}.zip`)));
let got = 0;
async function fetchOne(a, tries = 0) {
  const res = await fetch(`${BASE}/download-service/files/activity/${a.activityId}`, {
    headers: { Authorization: `Bearer ${bearer}` },
  });
  if (res.status === 429 && tries < 5) {
    await new Promise((r) => setTimeout(r, 5000 * (tries + 1)));
    return fetchOne(a, tries + 1);
  }
  if (!res.ok) return;
  fs.writeFileSync(path.join(CACHE, `${a.activityId}.zip`), Buffer.from(await res.arrayBuffer()));
  if (++got % 100 === 0) console.log(`heatmap: downloaded ${got} of ${missing.length}`);
}
for (let k = 0; k < missing.length; k += 4) {
  await Promise.all(missing.slice(k, k + 4).map((a) => fetchOne(a)));
}

// ---------------- 3. read the tracks ----------------
const tracks = [];
for (const a of gps) {
  const zip = path.join(CACHE, `${a.activityId}.zip`);
  if (!fs.existsSync(zip)) continue;
  let pts = [];
  try {
    const fit = execFileSync("unzip", ["-p", zip], { maxBuffer: 64 * 1024 * 1024 });
    pts = readFitPoints(fit);
  } catch {
    continue;
  }
  if (pts.length > 10) tracks.push({ sport: sportOf(a.activityType?.typeKey), pts, place: a.locationName || null });
}

// ---------------- 4. privacy zones ----------------
// places I start (or finish) from often, found by rounding to ~500 m
const ends = {};
for (const t of tracks) {
  for (const p of [t.pts[0], t.pts.at(-1)]) {
    const k = `${Math.round(p[0] / 0.005)},${Math.round(p[1] / 0.005)}`;
    (ends[k] ??= []).push(p);
  }
}
const zones = Object.values(ends)
  .filter((ps) => ps.length >= ZONE_MIN_STARTS)
  .map((ps) => [ps.reduce((s, p) => s + p[0], 0) / ps.length, ps.reduce((s, p) => s + p[1], 0) / ps.length]);
const private_ = (p) => zones.some((z) => metres(p, z) < ZONE_M);

// ---------------- 5. add them up ----------------
const cells = new Map(); // "i,j" → [run, ride, other]
for (const t of tracks) {
  const pts = trimEnds(t.pts, TRIM_M);
  const seen = new Set();
  for (let k = 0; k < pts.length; k++) {
    const p = pts[k];
    // fill the gap to the next point so a fast ride is a line, not dots
    const q = pts[k + 1] || p;
    const steps = Math.max(1, Math.ceil(Math.max(Math.abs(q[0] - p[0]), Math.abs(q[1] - p[1])) / (CELL / 2)));
    if (steps > 200) continue; // a GPS jump, not movement
    for (let s = 0; s < steps; s++) {
      const lat = p[0] + ((q[0] - p[0]) * s) / steps;
      const lng = p[1] + ((q[1] - p[1]) * s) / steps;
      if (private_([lat, lng])) continue;
      const key = `${Math.round(lat / CELL)},${Math.round(lng / CELL)}`;
      if (seen.has(key)) continue;
      seen.add(key);
      const c = cells.get(key) || [0, 0, 0];
      c[t.sport] += 1;
      cells.set(key, c);
    }
  }
}

// regions: group cells into ~50 km tiles, then name each from its activities
const tiles = new Map();
for (const [key, c] of cells) {
  const [i, j] = key.split(",").map(Number);
  const tk = `${Math.floor((i * CELL) / 0.5)},${Math.floor((j * CELL) / 0.5)}`;
  const t = tiles.get(tk) || { cells: [], total: 0 };
  t.cells.push([i, j, ...c]);
  t.total += c[0] + c[1] + c[2];
  tiles.set(tk, t);
}
// merge touching tiles into regions
const regions = [];
const seenTiles = new Set();
for (const tk of tiles.keys()) {
  if (seenTiles.has(tk)) continue;
  const queue = [tk];
  const members = [];
  seenTiles.add(tk);
  while (queue.length) {
    const cur = queue.pop();
    members.push(cur);
    const [a, b] = cur.split(",").map(Number);
    for (const [da, db] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]]) {
      const nk = `${a + da},${b + db}`;
      if (tiles.has(nk) && !seenTiles.has(nk)) {
        seenTiles.add(nk);
        queue.push(nk);
      }
    }
  }
  const rc = members.flatMap((m) => tiles.get(m).cells);
  const total = members.reduce((s, m) => s + tiles.get(m).total, 0);
  const lats = rc.map((c) => c[0] * CELL);
  const lngs = rc.map((c) => c[1] * CELL);
  const box = [Math.min(...lats), Math.min(...lngs), Math.max(...lats), Math.max(...lngs)];
  // name it after the place most of its activities say they were in
  const names = {};
  for (const t of tracks) {
    const p = t.pts[Math.floor(t.pts.length / 2)];
    if (t.place && p[0] >= box[0] && p[0] <= box[2] && p[1] >= box[1] && p[1] <= box[3]) names[t.place] = (names[t.place] || 0) + 1;
  }
  const name = Object.entries(names).sort((x, y) => y[1] - x[1])[0]?.[0] || "Somewhere";
  regions.push({ name, box, total, cells: rc });
}
regions.sort((a, b) => b.total - a.total);

// write: an index, and one file per region so the page only loads what it shows
fs.rmSync(OUT_DIR, { recursive: true, force: true });
fs.mkdirSync(OUT_DIR, { recursive: true });
const index = regions
  .filter((r) => r.cells.length > 40)
  .map((r, k) => {
    const file = `region-${k}.json`;
    fs.writeFileSync(path.join(OUT_DIR, file), JSON.stringify({ cell: CELL, cells: r.cells }));
    return { name: r.name, box: r.box.map((v) => Math.round(v * 1e4) / 1e4), cells: r.cells.length, file };
  });
fs.writeFileSync(
  path.join(OUT_DIR, "index.json"),
  JSON.stringify({ updated: new Date().toISOString(), activities: tracks.length, trimMetres: TRIM_M, zoneMetres: ZONE_M, regions: index }, null, 2) + "\n"
);
console.log(
  `heatmap: ${tracks.length} tracks, ${cells.size.toLocaleString()} cells, ${index.length} regions, ${zones.length} privacy zones applied`
);
