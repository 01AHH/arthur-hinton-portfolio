import WorldNav, { nextLevel } from "../components/WorldNav";
import WritingList from "../components/WritingList";
import { podcasts, writing } from "../data/site";

export const metadata = {
  title: "Writing",
  description:
    "Essays by Arthur Hinton on work, incentives, team structure, AI and building career capital, plus podcast conversations.",
  alternates: { canonical: "/writing" },
};

export default function Writing() {
  const next = nextLevel("writing");
  return (
    <div className="world world-writing">
      <WorldNav current="writing" />

      <section className="writing-hero">
        <p className="writing-kicker">03 — Writing</p>
        <h1 className="writing-title">
          Things I think about,
          <br />
          <em>written down.</em>
        </h1>
        <p className="writing-lede">
          Essays on work, ambition and getting better at things.
        </p>
      </section>

      <WritingList items={writing} />

      <section className="talking">
        <h2 className="talking-label">Also, talking</h2>
        <ul>
          {podcasts.map((p) => (
            <li key={p.url}>
              <a href={p.url} target="_blank" rel="noopener noreferrer">
                <span className="talking-show">{p.show}</span>
                <span className="talking-ep">{p.title}</span>
                <span className="talking-date">{p.date}</span>
              </a>
            </li>
          ))}
        </ul>
      </section>

      <footer className="world-next">
        <span>Deeper</span>
        <a href={next.href}>
          {next.label} <span aria-hidden="true">→</span>
        </a>
      </footer>
    </div>
  );
}
