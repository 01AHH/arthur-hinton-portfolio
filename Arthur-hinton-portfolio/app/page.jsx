import Link from "next/link";
import Face3D from "./components/Face3D";
import Intro from "./components/Intro";
import ExercisePanel from "./components/ExercisePanel";
import PlacesGlobe from "./components/PlacesGlobe";
import Reveal from "./components/Reveal";
import UsagePanel from "./components/UsagePanel";
import WrappedLauncher from "./components/WrappedLauncher";
import Chapters from "./components/lvl/Chapters";
import DotMatrix from "./components/lvl/DotMatrix";
import Heatmap from "./components/lvl/Heatmap";
import HmuCard from "./components/lvl/HmuCard";
import Nav from "./components/lvl/Nav";
import exercise from "./data/exercise.json";
import usage from "./data/usage.json";
import { experience, photos, pins, profile, writing } from "./data/site";
import { getContributions } from "./lib/contributions";
import { getProjects } from "./lib/github";
import { siteUrl } from "./lib/site-url";
import { wrappedExtras, wrappedFacts } from "./lib/wrapped";
import { groupPlaces } from "./lib/world-map";

/* The homepage has two levels. Level 0 is the Intro: plain paper, a stick
   figure, press Enter. Level 1 is everything below it: a dark, dense page
   in near-black, warm greys and one orange, with dot-matrix pictures made
   from real numbers. Everything is in the HTML from the start, so search
   engines read level 1 even though people meet level 0 first. */

export const revalidate = 3600;
export const metadata = { alternates: { canonical: "/" } };

const n = (v) => Math.round(v).toLocaleString("en-AU");
const big = (v) => (v >= 1e9 ? `${(v / 1e9).toFixed(2)}B` : v >= 1e6 ? `${(v / 1e6).toFixed(1)}M` : n(v));

// places to mark on the hero's wireframe globe, as [label, lat, lng, x%, y%]
const MARKS = [
  ["Melbourne", -37.8, 145.0, 63, 58],
  ["Hakuba", 36.7, 137.8, 77, 30],
  ["Bath", 51.4, -2.4, 20, 26],
  ["Capri", 40.6, 14.2, 13, 52],
  ["Wānaka", -44.7, 169.1, 84, 70],
];

export default async function Home() {
  const [projects, commits] = await Promise.all([getProjects(), getContributions(profile.githubUser)]);
  const today = new Date().toLocaleDateString("en-CA", { timeZone: "Australia/Melbourne" });
  const hasExercise = Object.keys(exercise.sports).length > 0;
  const facts = hasExercise ? wrappedFacts(exercise) : null;
  const extras = wrappedExtras({ usage, projects, commits, year: exercise.year });
  const wrapped = hasExercise && { facts, extras };

  const tokenDays = Object.fromEntries(
    Object.entries(usage.days).map(([d, v]) => [
      d,
      (v.claude ? v.claude.input + v.claude.output + v.claude.cacheWrite + v.claude.cacheRead : 0) +
        (v.claudeHistory?.tokens || 0) +
        (v.codex?.tokens || 0),
    ])
  );
  const trainDays = Object.fromEntries(Object.entries(exercise.days).map(([d, v]) => [d, v.minutes]));
  const current = experience.find((j) => j.roles[0]?.end === "Present");
  const pic = (name) => photos.find((p) => p.src.includes(name));
  const trips = ["hakuba", "capri", "milford-sound", "bath-poster"].map(pic).filter(Boolean);
  const launch = pic("a-piece-of-cake");
  const places = groupPlaces(photos, pins);

  const person = {
    "@context": "https://schema.org",
    "@type": "Person",
    name: profile.name,
    url: siteUrl,
    image: `${siteUrl}/photos/arthur.jpg`,
    jobTitle: "Growth Lead",
    worksFor: { "@type": "Organization", name: "InvestorHub" },
    address: { "@type": "PostalAddress", addressLocality: profile.location, addressCountry: "AU" },
    sameAs: [profile.linkedin, profile.github],
  };

  const chapters = [
    {
      title: "Growth",
      text: `${current ? `${current.roles[0].title} at ${current.company}. ` : ""}I like the part of a company where nobody has worked out the answer yet.`,
      cta: { href: "/work", label: "Where I've worked" },
      panel: (
        <figure className="lvl-panel-photo">
          <img src="/photos/arthur.jpg" alt="Arthur standing in a Melbourne laneway" loading="lazy" />
          <figcaption>
            <span className="lvl-mono">now()</span> {profile.now}
          </figcaption>
        </figure>
      ),
    },
    {
      title: "Operations",
      text: "With Empty Labs I buy small businesses, rebuild them and grow them, alongside growth partnerships with founders.",
      cta: { href: "/empty-labs", label: "Inside Empty Labs" },
      panel: launch ? (
        <figure className="lvl-panel-photo">
          <img src={launch.src} alt={launch.alt} loading="lazy" />
          <figcaption>
            <span className="lvl-mono">Feb 2026</span> Archer and me launching A Piece of Cake.
          </figcaption>
        </figure>
      ) : null,
    },
    {
      title: "Building things",
      text: `${projects.length} small tools I built because I wanted them to exist. All open source, mostly Mac apps.`,
      cta: { href: "/projects", label: "See them one at a time" },
      panel: (
        <ul className="lvl-apps">
          {projects.slice(0, 9).map((p) => (
            <li key={p.key}>
              <a href={p.url} target="_blank" rel="noopener noreferrer" title={p.blurb}>
                {p.icon ? <img src={p.icon} alt="" width="56" height="56" loading="lazy" /> : <span>{p.name.slice(0, 2)}</span>}
                <strong>{p.name}</strong>
                <em>{p.language || "Open source"}</em>
              </a>
            </li>
          ))}
        </ul>
      ),
    },
    {
      title: "Writing",
      text: "Essays on work, ambition and getting better at things.",
      cta: { href: "/writing", label: `Read all ${writing.length}` },
      panel: (
        <ol className="lvl-essays">
          {writing.slice(0, 5).map((w) => (
            <li key={w.url}>
              <Link href={w.url}>
                <span className="lvl-mono">{w.date}</span>
                <span>{w.title}</span>
                <span aria-hidden="true">→</span>
              </Link>
            </li>
          ))}
        </ol>
      ),
    },
    {
      title: "Exploring",
      text: `${places.length} places so far, every one of them starting from Melbourne.`,
      cta: { href: "#places", label: "Spin the globe" },
      panel: (
        <div className="lvl-trips">
          {trips.map((p) => (
            <figure key={p.src}>
              <img src={p.src} alt={p.alt} loading="lazy" />
              <figcaption className="lvl-mono">{p.short || p.place}</figcaption>
            </figure>
          ))}
        </div>
      ),
    },
    {
      title: "Running long distances",
      text: "3+ ultra marathons and 5+ marathons. Now moving onto cycling, tennis and bouldering.",
      cta: hasExercise ? { href: "#details", label: `My ${exercise.year} in training` } : null,
      panel: facts ? (
        <dl className="lvl-runstats">
          <div>
            <dt>Run in {facts.year}</dt>
            <dd>{n(facts.run?.km || 0)} km</dd>
          </div>
          <div>
            <dt>Ridden</dt>
            <dd>{n(facts.ride?.km || 0)} km</dd>
          </div>
          <div>
            <dt>Longest run</dt>
            <dd>{facts.run?.longest || 0} km</dd>
          </div>
          <div>
            <dt>Climbed</dt>
            <dd>{facts.everests}× Everest</dd>
          </div>
        </dl>
      ) : null,
    },
  ];

  return (
    <main className="lvl">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(person) }} />

      <Intro
        name={profile.name}
        place={`${profile.location}, AU`}
        line="Growth · Building · Running"
        statement="I grow companies, rebuild small businesses and run very long distances."
      />

      {wrapped && <WrappedLauncher {...wrapped} />}

      <Nav
        name={profile.name}
        links={[
          { href: "/work", label: "Work" },
          { href: "/projects", label: "Projects" },
          { href: "/writing", label: "Writing" },
          { href: "#places", label: "Places" },
          { href: "#numbers", label: "Numbers" },
          { href: "/training", label: "Training" },
        ]}
        cta={{ href: "#contact", label: "Say hi" }}
      />

      {/* hero */}
      <section className="lvl-sec lvl-hero" id="top">
        <div className="lvl-wrap lvl-hero-row">
          <h1 className="lvl-h1">
            Growth, building
            <br />
            and very long runs.
          </h1>
          <div className="lvl-hero-side">
            <p>
              I&apos;m Arthur. I lead growth at InvestorHub and rebuild small businesses with Empty Labs, from{" "}
              {profile.location}.
            </p>
            <div className="lvl-row">
              <a href="#what" className="lvl-btn lvl-btn-light">
                See what I do <span aria-hidden="true">→</span>
              </a>
              {wrapped && <WrappedLauncher {...wrapped} variant="ghost" />}
            </div>
          </div>
        </div>

        <div className="lvl-stage" aria-hidden="true">
          <svg className="lvl-orbit" viewBox="0 0 1000 520" preserveAspectRatio="xMidYMin slice">
            <g fill="none" stroke="currentColor">
              <circle cx="500" cy="620" r="470" />
              {[0.82, 0.6, 0.36, 0.12].map((k) => (
                <ellipse key={k} cx="500" cy="620" rx={470 * k} ry="470" />
              ))}
              {[-380, -300, -200, -90, 30].map((dy) => (
                <ellipse key={dy} cx="500" cy={620 + dy} rx={Math.sqrt(470 ** 2 - dy ** 2)} ry={Math.sqrt(470 ** 2 - dy ** 2) * 0.18} />
              ))}
            </g>
          </svg>
          {MARKS.map(([label, lat, lng, x, y]) => (
            <span key={label} className="lvl-mark" style={{ left: `${x}%`, top: `${y}%` }}>
              <i />
              <span className="lvl-mono">
                ({lat.toFixed(1)}, {lng.toFixed(1)})
              </span>
              <b>{label}</b>
            </span>
          ))}
          <div className="lvl-face">
            <Face3D distance={6.2} />
          </div>
          <div className="lvl-pill">
            <span className="lvl-mono">
              <span className="lvl-dim">await</span> arthur.<span className="lvl-accent">now</span>()
            </span>
            <span className="lvl-pill-out">{profile.now}</span>
          </div>
        </div>
      </section>

      {/* where I've worked, as a slow scrolling strip of logos */}
      <Reveal as="section" className="lvl-sec lvl-sec-tight">
        <div className="lvl-wrap">
          <div className="lvl-logos">
            <p className="lvl-label">Where I&apos;ve worked</p>
            <div className="lvl-marquee">
              {/* the list twice, so the loop has no seam; the copy is hidden from screen readers */}
              {[0, 1].map((copy) => (
                <ul key={copy} aria-hidden={copy === 1}>
                  {experience.map((j) => (
                    <li key={j.company}>
                      {j.logo ? (
                        <img src={j.logo} alt="" width="30" height="30" loading="lazy" />
                      ) : (
                        <span className="lvl-logo-blank">{j.company[0]}</span>
                      )}
                      {j.company}
                    </li>
                  ))}
                </ul>
              ))}
            </div>
          </div>
        </div>
      </Reveal>

      {/* what I do */}
      <Reveal as="section" className="lvl-sec" id="what">
        <div className="lvl-wrap lvl-split">
          <p className="lvl-label">What I do</p>
          <h2 className="lvl-h2">
            Six things I spend my time on, <span className="lvl-soft">one at a time.</span>
          </h2>
        </div>
        <div className="lvl-wrap">
          <Chapters items={chapters} />
        </div>
      </Reveal>

      {/* numbers */}
      <Reveal as="section" className="lvl-sec lvl-band" id="numbers">
        <div className="lvl-wrap">
          <h2 className="lvl-h2 lvl-h2-narrow">The numbers so far.</h2>
          <div className="lvl-stats">
            {extras.tokens && (
              <article className="lvl-stat">
                <span className="lvl-stat-icon" aria-hidden="true">◎</span>
                <h3>{big(extras.tokens.total)} tokens</h3>
                <p>burned with Claude and Codex this year</p>
                <DotMatrix values={tokenDays} end={today} label="A year of daily AI token use, as dots" />
              </article>
            )}
            {facts && (
              <article className="lvl-stat lvl-stat-ash">
                <span className="lvl-stat-icon" aria-hidden="true">↗</span>
                <h3>{n(facts.km)} km</h3>
                <p>run, ridden and hiked in {facts.year}</p>
                <DotMatrix values={trainDays} end={today} label="A year of training days, as dots" />
              </article>
            )}
            {extras.commits && (
              <article className="lvl-stat">
                <span className="lvl-stat-icon" aria-hidden="true">⌥</span>
                <h3>{n(extras.commits.total)} commits</h3>
                <p>and other contributions on GitHub</p>
                <DotMatrix values={commits} end={today} label="A year of GitHub contributions, as dots" />
              </article>
            )}
          </div>
        </div>
      </Reveal>

      {/* story band */}
      <Reveal as="section" className="lvl-sec">
        <div className="lvl-story">
          <div className="lvl-wrap lvl-story-row">
            <div>
              <p className="lvl-label lvl-label-dark">Featured · Empty Labs</p>
              <a href="/empty-labs" className="lvl-btn lvl-btn-outline lvl-btn-sm">
                Read the story <span aria-hidden="true">→</span>
              </a>
            </div>
            <p className="lvl-story-text">
              Archer and I launched A Piece of Cake in February 2026: a business we built from scratch in 28 days and put
              back out into the world.
            </p>
          </div>
        </div>
      </Reveal>

      {/* places */}
      {photos.length > 0 && (
        <Reveal as="section" className="lvl-sec" id="places">
          <div className="lvl-wrap lvl-split">
            <p className="lvl-label">Places</p>
            <h2 className="lvl-h2">
              My trips around the world. <span className="lvl-soft">Drag to spin, ⌘ and scroll to zoom.</span>
            </h2>
          </div>
          <div className="lvl-wrap">
            <PlacesGlobe places={places} dark />
          </div>
        </Reveal>
      )}

      {/* where I train: a preview of the GPS heatmap; the full map has its own page */}
      <Reveal as="section" className="lvl-sec" id="heatmap">
        <div className="lvl-wrap lvl-split">
          <p className="lvl-label">Where I train</p>
          <h2 className="lvl-h2">
            Every run and ride, on one map. <span className="lvl-soft">The brighter the line, the more often I&apos;ve been.</span>
          </h2>
        </div>
        <div className="lvl-wrap">
          <Heatmap compact />
          <div className="hm-more">
            <Link href="/training" className="lvl-btn">
              Open the full map <span aria-hidden="true">→</span>
            </Link>
          </div>
        </div>
      </Reveal>

      {/* the detail */}
      <Reveal as="section" className="lvl-sec lvl-band" id="details">
        <div className="lvl-wrap">
          <div className="lvl-split">
            <p className="lvl-label">The detail</p>
            <h2 className="lvl-h2">
              Every day, counted. <span className="lvl-soft">Training, tokens and commits.</span>
            </h2>
          </div>
          <div className="lvl-panels">
            {hasExercise && (
              <div className="lvl-card" id="exercise">
                <h3 className="lvl-card-h">Training</h3>
                <ExercisePanel data={exercise} today={today} />
              </div>
            )}
            <div className="lvl-card" id="usage">
              <h3 className="lvl-card-h">AI and GitHub</h3>
              <UsagePanel tokens={usage.days} updated={usage.updated} commits={commits} today={today} />
            </div>
          </div>
        </div>
      </Reveal>

      {/* contact */}
      <Reveal as="section" className="lvl-sec" id="contact">
        <div className="lvl-wrap lvl-cta">
          <div>
            <h2 className="lvl-h2">
              Up for a ride, a hit or a climb? <span className="lvl-soft">I&apos;m one email away.</span>
            </h2>
            <ul className="lvl-links">
              <li>
                <a href={`mailto:${profile.email}`}>Email</a>
              </li>
              <li>
                <a href={profile.linkedin}>LinkedIn</a>
              </li>
              <li>
                <a href={profile.github}>GitHub</a>
              </li>
            </ul>
          </div>
          <HmuCard
            email={profile.email}
            options={[
              { tab: "Ride", subject: "Ride?", lines: ["Beach Road loop", "Saturday, 6am", "coffee after"], ok: "Bike's pumped." },
              { tab: "Hit", subject: "Tennis?", lines: ["one set, maybe three", "any court in Melbourne"], ok: "Racquet's restrung." },
              { tab: "Climb", subject: "Bouldering?", lines: ["a few easy problems", "then the hard ones"], ok: "Chalk's packed." },
              { tab: "Coffee", subject: "Coffee?", lines: ["growth, small businesses", "or a long run"], ok: "I'm buying." },
            ]}
          />
        </div>
      </Reveal>

      <footer className="lvl-foot">
        <div className="lvl-wrap lvl-foot-row">
          <span className="lvl-mono">© {new Date().getFullYear()} {profile.name}</span>
          <a href="#top" className="lvl-mono">
            Back to top ↑
          </a>
        </div>
      </footer>
    </main>
  );
}
