import { hiddenRepos, profile, repoNotes } from "../data/site";

/* Public repos from GitHub, refreshed at most once an hour.
   Falls back to the hand-written list if the API is unreachable. */
export async function getProjects() {
  const hidden = new Set(hiddenRepos.map((r) => r.toLowerCase()));

  try {
    const res = await fetch(
      `https://api.github.com/users/${profile.githubUser}/repos?per_page=100&sort=pushed`,
      {
        headers: { Accept: "application/vnd.github+json" },
        next: { revalidate: 3600 },
      }
    );
    if (!res.ok) throw new Error(`GitHub ${res.status}`);
    const repos = await res.json();

    return repos
      .filter((r) => !r.fork && !r.archived && !hidden.has(r.name.toLowerCase()))
      .map((r) => {
        const note = repoNotes[r.name] || {};
        return {
          key: r.name,
          name: note.name || r.name,
          blurb: note.blurb || r.description || "",
          icon: note.icon || null,
          url: r.html_url,
          homepage: r.homepage || null,
          language: r.language,
          updated: r.pushed_at,
        };
      })
      .sort((a, b) => new Date(b.updated) - new Date(a.updated));
  } catch {
    return Object.entries(repoNotes).map(([key, note]) => ({
      key,
      name: note.name,
      blurb: note.blurb,
      icon: note.icon || null,
      url: `${profile.github}/${key}`,
      homepage: null,
      language: null,
      updated: null,
    }));
  }
}
