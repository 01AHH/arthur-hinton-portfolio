import Frame, { Ext, Label } from "../../components/Frame";

export const metadata = {
  title: "InvestorHub",
  alternates: { canonical: "/investorhub" },
  description:
    "What InvestorHub does, why digitising investor relations matters, and what I work on there in Growth.",
};

const problem = [
  {
    title: "A listed company usually doesn't know who owns it",
    body: "Shares are held through brokers and custodians, so the register a company receives is a list of holdings, not a list of relationships. Most boards can tell you how many retail shareholders they have and almost nothing about who those people are or what they care about.",
  },
  {
    title: "So communication gets outsourced",
    body: "The traditional fix is intermediaries — IR advisory firms, brokers, roadshows. That works for the institutional end of the register. It does very little for the thousands of retail holders who collectively move liquidity.",
  },
  {
    title: "Which means the retail base is flown blind",
    body: "Announcements go out to the market and the company has no reliable way to know who read them, who cared, or who bought. Every campaign is judged on share price and hope.",
  },
];

const whatItDoes = [
  {
    title: "Communication",
    body: "Investor hubs and company website tools, announcements, and webinars — the owned channels a listed company uses to talk to its shareholders directly instead of through a middle layer.",
  },
  {
    title: "Data and insight",
    body: "Registry analytics and reporting that connect what a company communicates to what actually happens on its register, so IR activity can finally be measured rather than assumed.",
  },
];

export default function InvestorHub() {
  return (
    <main>
      <Frame current="work">
        <article className="frame-prose max-w-[640px] mx-auto space-y-12">
          <header>
            <p className="small uppercase mb-3">Growth Lead · Jun 2026 – Present</p>
            <h1 className="text-[32px] sm:text-[40px] font-semibold leading-[1.05] tracking-tight mb-5">
              InvestorHub
            </h1>
            <p className="text-[16px] leading-[1.55] mb-4">
              InvestorHub is a B2B SaaS platform that lets listed companies own the relationship
              with their investors, reaching the whole share register directly instead of through
              an intermediary.
            </p>
            <p className="text-[15px] leading-[1.6] text-[var(--muted)]">
              I lead growth there. The short version of why the company exists: a listed company
              has thousands of people who own a piece of it and almost no direct way to speak to
              them. InvestorHub closes that gap, and then makes the result measurable.
            </p>
          </header>
          <section>
            <Label>The problem</Label>
            <Numbered items={problem} />
          </section>
          <section>
            <Label>What the platform does</Label>
            <Numbered items={whatItDoes} />
            <p className="text-[14px] leading-[1.6] mt-6 border-l-2 border-[var(--ink)] pl-4">
              The customer is the listed company, but the value only shows up when retail investors
              actually engage. It is a B2B product with a B2C success condition, which changes almost
              every growth decision downstream.
            </p>
          </section>
          <section>
            <Label>Where it operates</Label>
            <p className="text-[14px] leading-[1.6] text-[var(--muted)]">
              Australia (ASX) first, then the United Kingdom (LSE), with real depth in biotech,
              healthcare, resources and mining.
            </p>
          </section>
          <section>
            <Label>Why I joined</Label>
            <p className="text-[14px] leading-[1.6] text-[var(--muted)]">
              Most growth roles hand you a channel. This one hands you a category that is still being
              defined. For most companies, digitising investor relations is a capability they have
              never had, which makes the work as much about explaining the category as selling the
              product, and that mix of positioning, go-to-market and analytics is the problem I wanted
              to be closer to.
            </p>
          </section>
          <p className="small uppercase flex gap-5">
            <Ext href="https://investorhub.com">investorhub.com ↗</Ext>
            <Ext href="/#work">← Back</Ext>
          </p>
        </article>
      </Frame>
    </main>
  );
}

function Numbered({ items }) {
  return (
    <ol className="space-y-5">
      {items.map((it, i) => (
        <li key={it.title} className="flex gap-4">
          <span className="small text-[var(--muted)] pt-[3px] w-5 shrink-0 tabular-nums">
            {String(i + 1).padStart(2, "0")}
          </span>
          <div>
            <h3 className="text-[15px] font-semibold mb-1">{it.title}</h3>
            <p className="text-[14px] leading-[1.55] text-[var(--muted)]">{it.body}</p>
          </div>
        </li>
      ))}
    </ol>
  );
}
