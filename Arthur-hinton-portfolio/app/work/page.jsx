import WorkStack from "../components/WorkStack";
import WorldNav, { nextLevel } from "../components/WorldNav";
import { experience } from "../data/site";

export const metadata = {
  title: "Work",
  description:
    "Where Arthur Hinton has worked: growth at InvestorHub, Slice and Paylater Travel, coaching at Startmate, and the companies he co-founded.",
  alternates: { canonical: "/work" },
};

const dates = (r) => (r.start ? `${r.start} – ${r.end}` : "");

export default function Work() {
  const next = nextLevel("work");
  return (
    <div className="world world-work">
      <WorldNav current="work" />

      <section className="work-hero">
        <p className="work-kicker">02 — Work</p>
        <h1 className="work-title">
          Where I&apos;ve
          <br />
          worked<span className="work-dot">.</span>
        </h1>
        <p className="work-lede">
          {experience.length} places since 2022. Some I joined, some I started. Scroll and they
          stand up one by one.
        </p>
      </section>

      <WorkStack>
        {experience.map((job, i) => (
          <div
            key={job.company}
            className="slab-wrap"
            style={{ "--i": i, top: `calc(9vh + ${i * 16}px)` }}
          >
            <article className="slab">
              <div className="slab-head">
                <span className="slab-no">{String(i + 1).padStart(2, "0")}</span>
                {job.own && <span className="slab-tag">Started it</span>}
              </div>
              <div className="slab-body">
                <h2 className="slab-company">
                  {job.href ? (
                    <a
                      href={job.href}
                      {...(job.href.startsWith("http")
                        ? { target: "_blank", rel: "noopener noreferrer" }
                        : {})}
                    >
                      {job.company}
                      <span className="slab-arrow">{job.href.startsWith("http") ? "↗" : "→"}</span>
                    </a>
                  ) : (
                    job.company
                  )}
                </h2>
                <div className="slab-detail">
                  <ul className="slab-roles">
                    {job.roles.map((r) => (
                      <li key={r.title}>
                        <span>{r.title}</span>
                        {r.start && <span className="slab-dates">{dates(r)}</span>}
                      </li>
                    ))}
                  </ul>
                  {job.summary && <p className="slab-summary">{job.summary}</p>}
                  {job.links && (
                    <p className="slab-links">
                      {job.links.map((l) => (
                        <a key={l.href} href={l.href} target="_blank" rel="noopener noreferrer">
                          {l.label} ↗
                        </a>
                      ))}
                    </p>
                  )}
                </div>
              </div>
            </article>
          </div>
        ))}
      </WorkStack>

      <footer className="world-next">
        <span>Deeper</span>
        <a href={next.href}>
          {next.label} <span aria-hidden="true">→</span>
        </a>
      </footer>
    </div>
  );
}
