import { getPosts } from "./lib/posts";
import { siteUrl } from "./lib/site-url";

export default function sitemap() {
  const now = new Date();
  return [
    { path: "/", priority: 1 },
    { path: "/work", priority: 0.8 },
    { path: "/training", priority: 0.7 },
    { path: "/writing", priority: 0.8 },
    { path: "/projects", priority: 0.8 },
    { path: "/investorhub", priority: 0.6 },
    { path: "/empty-labs", priority: 0.6 },
  ]
    .map(({ path, priority }) => ({
      url: `${siteUrl}${path}`,
      lastModified: now,
      changeFrequency: "monthly",
      priority,
    }))
    .concat(
      getPosts().map((p) => ({
        url: `${siteUrl}/writing/${p.slug}`,
        lastModified: new Date(`${p.date}T00:00:00Z`),
        changeFrequency: "yearly",
        priority: 0.7,
      }))
    );
}
