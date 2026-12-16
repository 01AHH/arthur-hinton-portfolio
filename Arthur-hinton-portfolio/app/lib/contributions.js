/* GitHub's public contribution calendar for a user: one count per day for the
   last year, the same numbers as the green squares on their profile. Read
   from the public calendar page, refreshed at most hourly. */
export async function getContributions(user) {
  try {
    const res = await fetch(`https://github.com/users/${user}/contributions`, {
      headers: { "User-Agent": "portfolio-site" },
      next: { revalidate: 3600 },
    });
    if (!res.ok) return null;
    const html = await res.text();
    const dates = {};
    for (const m of html.matchAll(/data-date="(\d{4}-\d{2}-\d{2})" id="([^"]+)"/g)) dates[m[2]] = m[1];
    const days = {};
    for (const m of html.matchAll(/for="([^"]+)"[^>]*>([^<]*)<\/tool-tip>/g)) {
      const date = dates[m[1]];
      if (!date) continue;
      const n = /^(\d+) contribution/.exec(m[2].trim());
      days[date] = n ? Number(n[1]) : 0;
    }
    return Object.keys(days).length ? days : null;
  } catch {
    return null;
  }
}
