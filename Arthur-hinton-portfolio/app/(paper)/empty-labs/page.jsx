import Frame, { Ext, Label } from "../../components/Frame";

export const metadata = {
  title: "Empty Labs",
  alternates: { canonical: "/empty-labs" },
  description:
    "We acquire small businesses and rebuild them as service businesses, and build growth strategies for other companies for a fee.",
};

const arms = [
  {
    title: "Acquire and rebuild",
    body: "We buy small businesses and rebuild them as service businesses. The asset we're buying is demand that already exists — customers, cash flow, a proven appetite. What usually needs replacing is the model around it: most small operators compete on price when the thing their customers actually pay for is the service.",
  },
  {
    title: "Growth partnerships",
    body: "We build growth strategies for other companies and make the introductions that let them execute, for a fee. It's the same work we do inside our own businesses, sold to people who need the plan and the network rather than another headcount.",
  },
];

const ventures = [
  {
    name: "The Removalist Melbourne",
    url: "https://theremovalistmelbourne.com",
    meta: "B2C · Services",
    tags: ["Operations", "Logistics"],
    description:
      "Final-mile delivery for high-end and designer furniture, built around experience rather than price. The clearest version of the thesis: the same job, repositioned around what the customer actually cares about.",
  },
  {
    name: "Float Media",
    url: "https://floatmedia.com.au",
    meta: "B2B · Media",
    tags: ["Advertising", "Offline"],
    description:
      "High-density awareness advertising on the side of trucks and vans. Genuinely cheap impressions in a channel most businesses have stopped thinking about.",
  },
  {
    name: "Certainty Savings",
    url: "https://certaintysavings.net",
    meta: "B2B2C · Fintech",
    tags: ["Product", "Payments", "Loyalty"],
    description:
      "Lets a business offer its customers automated savings plans toward its own services, so an interested customer becomes a committed one long before they reach checkout.",
  },
  {
    name: "A Piece of Cake",
    url: "https://apieceofcake.au",
    meta: "B2B · AI",
    tags: ["AI", "Productivity", "SaaS"],
    description:
      "Capture, organise and share meeting notes with AI-generated summaries. Walk out of a meeting already looking switched on.",
    photo: {
      src: "/photos/places/a-piece-of-cake-launch.jpg",
      alt: "Archer feeding Arthur a bite of cake in a Melbourne laneway on launch day",
      caption: "Archer and me on launch day, Feb 2026.",
    },
  },
];

const why = [
  {
    title: "Buying beats starting from zero",
    body: "An existing business arrives with customers, revenue and a demand signal. You skip the expensive part where you find out nobody wanted it, and go straight to the part you can actually be good at.",
  },
  {
    title: "Service is the cheapest lever available",
    body: "Small businesses are usually run as commodities because that's how they were bought. Rebuilding one around the service — how it's delivered, what it feels like, what it's worth — moves margin without moving the cost base much at all.",
  },
  {
    title: "We only sell what we operate",
    body: "The growth strategies we charge for are the ones we've run on our own P&L first. That's the whole reason the second arm exists: the advice has somewhere real to have been tested.",
  },
];

export default function EmptyLabs() {
  return (
    <main>
      <Frame current="work">
        <article className="frame-prose max-w-[640px] mx-auto space-y-12">
          <header>
            <p className="small uppercase mb-3">Partner · Dec 2025 – Present</p>
            <h1 className="text-[32px] sm:text-[40px] font-semibold leading-[1.05] tracking-tight mb-5">
              Empty Labs
            </h1>
            <p className="text-[16px] leading-[1.55] mb-4">
              Empty Labs buys small businesses and rebuilds them as service businesses. Alongside
              that, we build growth strategies for other people&apos;s companies, and make the
              introductions that unlock them, for a fee.
            </p>
            <p className="text-[15px] leading-[1.6] text-[var(--muted)]">
              Two arms, one idea. Most small businesses are sitting on demand they don&apos;t know
              how to price, and most growing companies are one plan and one introduction away from
              their next step. We work on both ends of that.
            </p>
          </header>
          <section>
            <Label>How we work</Label>
            <Numbered items={arms} />
          </section>
          <section>
            <Label>What we&apos;re working on</Label>
            <ul className="space-y-5">
              {ventures.map((v) => (
                <li key={v.name}>
                  <Ext href={v.url} className="text-[15px] font-semibold">{v.name} ↗</Ext>
                  <span className="small text-[var(--muted)] ml-2">{v.meta}</span>
                  <p className="text-[14px] leading-[1.55] text-[var(--muted)] mt-1">{v.description}</p>
                  {v.photo && (
                    <figure className="mt-4">
                      <img
                        src={v.photo.src}
                        alt={v.photo.alt}
                        loading="lazy"
                        className="w-full max-w-[360px] rounded-[8px]"
                      />
                      <figcaption className="small uppercase mt-2">{v.photo.caption}</figcaption>
                    </figure>
                  )}
                </li>
              ))}
            </ul>
          </section>
          <section>
            <Label>Why this model</Label>
            <Numbered items={why} />
          </section>
          <section>
            <Label>Work with us</Label>
            <p className="text-[14px] leading-[1.6] text-[var(--muted)]">
              If you&apos;re selling a small business and want it to end up in decent hands, or
              you&apos;re growing one and need the strategy and the introductions rather than another
              hire, that&apos;s the conversation.
            </p>
          </section>
          <p className="small uppercase flex gap-5">
            <Ext href="https://emptylabs.co/">emptylabs.co ↗</Ext>
            <Ext href="mailto:arthur.h.hinton@gmail.com">Get in touch</Ext>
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
