#!/usr/bin/env node
/* Adds up AI token usage per day and saves it to app/data/usage.json.

   Three sources on this Mac, whichever account was signed in at the time:
   - Claude Code (the CLI): ~/.claude/projects
   - Claude desktop app sessions (Cowork / agent mode):
     ~/Library/Application Support/Claude/local-agent-mode-sessions
   - Codex (OpenAI): ~/.codex/state_5.sqlite, one token total per thread,
     counted on the day the thread started
   - Claude Code's own stats cache, ~/.claude/stats-cache.json, which keeps a
     lifetime token total after the logs above are deleted. Whatever that total
     has beyond the logs is spread over the days it says I was active, in
     proportion to messages sent, and saved as "claudeHistory" (estimated days)

   Only daily totals are read and stored: no project names, prompts or
   replies ever leave the logs. Claude Code deletes old logs (after 30 days
   by default), so a day that's already saved here is kept, and a day is only
   ever raised, never lowered: the history grows from the first sync onwards.

   Run it with `npm run usage:sync`. */

import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import readline from "node:readline";

const TZ = "Australia/Melbourne";
const HOME = os.homedir();
const CLAUDE_LOGS = [
  path.join(HOME, ".claude", "projects"),
  path.join(HOME, "Library", "Application Support", "Claude", "local-agent-mode-sessions"),
];
const CODEX_DB = path.join(HOME, ".codex", "state_5.sqlite");
const OUT = path.join(path.dirname(new URL(import.meta.url).pathname), "..", "app", "data", "usage.json");

const dayOf = (ms) => new Date(ms).toLocaleDateString("en-CA", { timeZone: TZ });
const blankClaude = () => ({ input: 0, output: 0, cacheWrite: 0, cacheRead: 0, replies: 0 });

function* walk(dir) {
  let entries = [];
  try {
    entries = fs.readdirSync(dir, { withFileTypes: true });
  } catch {
    return;
  }
  for (const e of entries) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) yield* walk(p);
    else if (e.name.endsWith(".jsonl")) yield p;
  }
}

// ---- Claude: every reply's usage, de-duplicated across all log folders
const claude = {};
const seen = new Set();
for (const root of CLAUDE_LOGS) {
  for (const file of walk(root)) {
    const rl = readline.createInterface({ input: fs.createReadStream(file), crlfDelay: Infinity });
    for await (const line of rl) {
      if (!line.includes('"usage"')) continue;
      let d;
      try {
        d = JSON.parse(line);
      } catch {
        continue;
      }
      const u = d.message?.usage;
      if (!u || !d.timestamp) continue;
      const key = `${d.message.id}:${d.requestId}`;
      if (seen.has(key)) continue;
      seen.add(key);
      const t = (claude[dayOf(d.timestamp)] ??= blankClaude());
      t.input += u.input_tokens || 0;
      t.output += u.output_tokens || 0;
      t.cacheWrite += u.cache_creation_input_tokens || 0;
      t.cacheRead += u.cache_read_input_tokens || 0;
      t.replies += 1;
    }
  }
}

// ---- Claude Code history the logs no longer have, from its stats cache
const history = {};
const statsFile = path.join(HOME, ".claude", "stats-cache.json");
if (fs.existsSync(statsFile)) {
  try {
    const st = JSON.parse(fs.readFileSync(statsFile, "utf8"));
    const upTo = st.lastComputedDate;
    const lifetime = Object.values(st.modelUsage || {}).reduce(
      (t, u) => t + (u.inputTokens || 0) + (u.outputTokens || 0) + (u.cacheReadInputTokens || 0) + (u.cacheCreationInputTokens || 0),
      0
    );
    // only the command-line logs feed the stats cache; the desktop app keeps its own
    const cliSeen = new Set();
    let inLogs = 0;
    for (const file of walk(CLAUDE_LOGS[0])) {
      for (const line of fs.readFileSync(file, "utf8").split("\n")) {
        if (!line.includes('"usage"')) continue;
        let d;
        try {
          d = JSON.parse(line);
        } catch {
          continue;
        }
        const u = d.message?.usage;
        if (!u || !d.timestamp || dayOf(d.timestamp) > upTo) continue;
        const key = `${d.message.id}:${d.requestId}`;
        if (cliSeen.has(key)) continue;
        cliSeen.add(key);
        inLogs += (u.input_tokens || 0) + (u.output_tokens || 0) + (u.cache_read_input_tokens || 0) + (u.cache_creation_input_tokens || 0);
      }
    }
    const missing = lifetime - inLogs;
    const active = (st.dailyActivity || []).filter((d) => d.date <= upTo && d.messageCount > 0);
    const messages = active.reduce((t, d) => t + d.messageCount, 0);
    if (missing > 0 && messages > 0) {
      for (const d of active) history[d.date] = { tokens: Math.round((missing * d.messageCount) / messages) };
    }
  } catch (e) {
    console.warn("usage: couldn't read Claude Code's stats cache:", e.message);
  }
}

// ---- Codex: one total per thread
const codex = {};
if (fs.existsSync(CODEX_DB)) {
  try {
    const rows = JSON.parse(
      execFileSync("sqlite3", ["-readonly", "-json", CODEX_DB, "select created_at_ms as at, tokens_used as tokens from threads"], {
        encoding: "utf8",
      }) || "[]"
    );
    for (const r of rows) {
      if (!r.tokens) continue;
      const t = (codex[dayOf(r.at)] ??= { tokens: 0, threads: 0 });
      t.tokens += r.tokens;
      t.threads += 1;
    }
  } catch (e) {
    console.warn("usage: couldn't read Codex usage:", e.message);
  }
}

// ---- merge into what's saved: keep every saved day, only ever raise numbers
const saved = fs.existsSync(OUT) ? JSON.parse(fs.readFileSync(OUT, "utf8")) : { days: {} };
const days = {};
for (const [day, v] of Object.entries(saved.days || {})) {
  // older files stored Claude's numbers at the top level of each day
  days[day] = v.claude || v.codex || v.claudeHistory ? { ...v } : { claude: v };
}
const raise = (old = {}, next) => Object.fromEntries(Object.entries(next).map(([k, v]) => [k, Math.max(v, old[k] || 0)]));
let changed = 0;
for (const [source, data] of [["claude", claude], ["claudeHistory", history], ["codex", codex]]) {
  for (const [day, t] of Object.entries(data)) {
    const before = JSON.stringify(days[day]?.[source]);
    days[day] = { ...days[day], [source]: raise(days[day]?.[source], t) };
    if (JSON.stringify(days[day][source]) !== before) changed++;
  }
}

const sorted = Object.fromEntries(Object.entries(days).sort(([a], [b]) => a.localeCompare(b)));
fs.writeFileSync(
  OUT,
  JSON.stringify({ sources: ["Claude Code", "Claude desktop", "Codex"], timeZone: TZ, updated: new Date().toISOString(), days: sorted }, null, 2) + "\n"
);

const sum = (src) =>
  Object.values(sorted).reduce((s, d) => {
    const t = d[src];
    if (!t) return s;
    return s + (src === "claude" ? t.input + t.output + t.cacheWrite + t.cacheRead : t.tokens);
  }, 0);
const first = Object.keys(sorted)[0];
console.log(
  `usage: ${Object.keys(sorted).length} days since ${first}, ${changed} updated. Claude ${sum("claude").toLocaleString()} + ${sum("claudeHistory").toLocaleString()} from the stats cache, Codex ${sum("codex").toLocaleString()} tokens`
);
