import Link from "next/link";
import { notFound } from "next/navigation";
import Nav from "../../components/lvl/Nav";
import { profile } from "../../data/site";
import { getPost, getPosts, monthYear, renderMarkdown } from "../../lib/posts";
import { siteUrl } from "../../lib/site-url";

export const dynamicParams = false;

export function generateStaticParams() {
  return getPosts().map((p) => ({ slug: p.slug }));
}

export function generateMetadata({ params }) {
  const post = getPost(params.slug);
  if (!post) return {};
  const url = `/writing/${post.slug}`;
  return {
    title: post.title,
    description: post.description,
    alternates: { canonical: url },
    authors: [{ name: profile.name, url: siteUrl }],
    openGraph: {
      type: "article",
      url,
      title: post.title,
      description: post.description,
      publishedTime: post.date,
      authors: [profile.name],
    },
    twitter: { card: "summary_large_image", title: post.title, description: post.description },
  };
}

export default function Post({ params }) {
  const post = getPost(params.slug);
  if (!post) notFound();
  const { html, toc } = renderMarkdown(post.body);
  const all = getPosts();
  const at = all.findIndex((p) => p.slug === post.slug);
  const newer = all[at - 1];
  const older = all[at + 1];

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: post.title,
    description: post.description,
    datePublished: post.date,
    wordCount: post.words,
    url: `${siteUrl}/writing/${post.slug}`,
    mainEntityOfPage: `${siteUrl}/writing/${post.slug}`,
    author: { "@type": "Person", name: profile.name, url: siteUrl },
    publisher: { "@type": "Person", name: profile.name, url: siteUrl },
  };

  return (
    <main className="lvl">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <Nav
        name={profile.name}
        links={[
          { href: "/writing", label: "Writing" },
          { href: "/work", label: "Work" },
          { href: "/projects", label: "Projects" },
          { href: "/training", label: "Training" },
        ]}
        cta={{ href: "/#contact", label: "Say hi" }}
      />

      <article className="post">
        <header className="post-head">
          <Link href="/writing" className="post-back lvl-mono">
            ← All writing
          </Link>
          <h1 className="post-title">{post.title}</h1>
          <p className="post-lede">{post.description}</p>
          <p className="post-meta lvl-mono">
            <span>{profile.name}</span>
            <time dateTime={post.date}>{monthYear(post.date)}</time>
            <span>{post.minutes} min read</span>
          </p>
        </header>

        <div className="post-grid">
          {toc.length > 2 && (
            <nav className="post-toc" aria-label="In this piece">
              <p className="lvl-label">In this piece</p>
              <ol>
                {toc.map((t) => (
                  <li key={t.id}>
                    <a href={`#${t.id}`}>{t.text}</a>
                  </li>
                ))}
              </ol>
            </nav>
          )}
          <div className="post-body" dangerouslySetInnerHTML={{ __html: html }} />
        </div>

        <footer className="post-foot">
          <p className="post-hmu">
            Thoughts on this? <a href={`mailto:${profile.email}?subject=${encodeURIComponent(post.title)}`}>Email me</a>.
          </p>
          <div className="post-next">
            {older && (
              <Link href={`/writing/${older.slug}`}>
                <span className="lvl-mono">Older</span>
                {older.title}
              </Link>
            )}
            {newer && (
              <Link href={`/writing/${newer.slug}`} className="post-next-r">
                <span className="lvl-mono">Newer</span>
                {newer.title}
              </Link>
            )}
          </div>
        </footer>
      </article>
    </main>
  );
}
