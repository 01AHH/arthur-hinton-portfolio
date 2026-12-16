import fs from "node:fs";
import path from "node:path";

/* Blog posts: one Markdown file each in content/writing/, with a small
   front-matter block (title, date, description). The renderer below covers
   only what the essays use: headings, paragraphs, lists, quotes, rules, bold,
   italics and links. Everything is escaped first, so no raw HTML gets through. */

const DIR = path.join(process.cwd(), "content", "writing");

function parse(file) {
  const raw = fs.readFileSync(path.join(DIR, file), "utf8");
  const m = raw.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
  const meta = {};
  for (const line of (m?.[1] || "").split("\n")) {
    const i = line.indexOf(":");
    if (i > 0) meta[line.slice(0, i).trim()] = line.slice(i + 1).trim().replace(/^"(.*)"$/, "$1");
  }
  const body = m ? m[2] : raw;
  const words = body.split(/\s+/).filter(Boolean).length;
  return {
    slug: file.replace(/\.md$/, ""),
    title: meta.title,
    date: meta.date,
    description: meta.description,
    body,
    words,
    minutes: Math.max(1, Math.round(words / 230)),
  };
}

export function getPosts() {
  return fs
    .readdirSync(DIR)
    .filter((f) => f.endsWith(".md"))
    .map(parse)
    .sort((a, b) => (a.date < b.date ? 1 : -1));
}

export function getPost(slug) {
  return getPosts().find((p) => p.slug === slug) || null;
}

export const monthYear = (iso) =>
  new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-AU", { month: "short", year: "numeric", timeZone: "UTC" });

// ---------------- Markdown → HTML ----------------
const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const slugify = (s) =>
  s
    .toLowerCase()
    .replace(/<[^>]+>/g, "")
    .replace(/&[a-z]+;/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

function inline(text) {
  let s = esc(text);
  s = s.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, label, href) => {
    const safe = /^(https?:|\/|#|mailto:)/.test(href) ? href : "#";
    const ext = /^https?:/.test(safe);
    return `<a href="${safe}"${ext ? ' target="_blank" rel="noopener noreferrer"' : ""}>${label}</a>`;
  });
  s = s.replace(/\*\*\*(.+?)\*\*\*/g, "<strong><em>$1</em></strong>");
  s = s.replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>");
  s = s.replace(/(^|[^*])\*(?!\s)(.+?)\*/g, "$1<em>$2</em>");
  return s;
}

// ![alt](/path "caption") on a line of its own; only local paths are allowed
const IMG = /^!\[([^\]]*)\]\((\/[^\s)"]+)(?:\s+"([^"]*)")?\)\s*$/;

function blocks(md) {
  const lines = md.replace(/\r/g, "").split("\n");
  const out = [];
  const toc = [];
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    if (!line.trim()) {
      i++;
      continue;
    }
    let h;
    if ((h = line.match(/^(#{2,4})\s+(.*)$/))) {
      const level = h[1].length;
      const html = inline(h[2]);
      const id = slugify(html);
      if (level === 2) toc.push({ id, text: html.replace(/<[^>]+>/g, "") });
      out.push(`<h${level} id="${id}">${html}</h${level}>`);
      i++;
    } else if (IMG.test(line)) {
      // one or more image lines in a row: one figure, or a side-by-side pair
      const figs = [];
      while (i < lines.length && IMG.test(lines[i])) figs.push(lines[i++].match(IMG));
      const one = ([, alt, src, cap]) =>
        `<figure><img src="${esc(src)}" alt="${esc(alt)}" loading="lazy" decoding="async" />${
          cap ? `<figcaption>${esc(cap)}</figcaption>` : ""
        }</figure>`;
      out.push(figs.length > 1 ? `<div class="post-pair">${figs.map(one).join("")}</div>` : one(figs[0]));
    } else if (/^---+$/.test(line.trim())) {
      out.push("<hr />");
      i++;
    } else if (line.startsWith(">")) {
      const inner = [];
      while (i < lines.length && lines[i].startsWith(">")) inner.push(lines[i++].replace(/^>\s?/, ""));
      out.push(`<blockquote>${blocks(inner.join("\n")).html}</blockquote>`);
    } else if (/^\s*[-*]\s+/.test(line) || /^\s*\d+\.\s+/.test(line)) {
      const ordered = /^\s*\d+\./.test(line);
      const items = [];
      while (i < lines.length && (/^\s*([-*]|\d+\.)\s+/.test(lines[i]) || (/^\s{2,}\S/.test(lines[i]) && items.length))) {
        if (/^\s*([-*]|\d+\.)\s+/.test(lines[i])) items.push(lines[i].replace(/^\s*([-*]|\d+\.)\s+/, ""));
        else items[items.length - 1] += " " + lines[i].trim();
        i++;
      }
      const tag = ordered ? "ol" : "ul";
      out.push(`<${tag}>${items.map((t) => `<li>${inline(t)}</li>`).join("")}</${tag}>`);
    } else {
      const para = [];
      while (i < lines.length && lines[i].trim() && !/^(#{2,4}\s|>|---+$|\s*[-*]\s|\s*\d+\.\s|!\[)/.test(lines[i])) {
        para.push(lines[i++]);
      }
      // a single newline inside a paragraph is a line break (the essays use it for label lines)
      out.push(`<p>${para.map(inline).join("<br />")}</p>`);
    }
  }
  return { html: out.join("\n"), toc };
}

export const renderMarkdown = (md) => blocks(md);
