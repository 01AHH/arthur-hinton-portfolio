import { photos, profile } from "../data/site";
import Reveal from "./Reveal";

export const nav = [
  { id: "home", label: "A.H.", href: "/" },
  { id: "work", label: "Work", href: "/work" },
  { id: "writing", label: "Writing", href: "/writing" },
  { id: "projects", label: "Projects", href: "/projects" },
  ...(photos.length ? [{ id: "places", label: "Places", href: "/#places" }] : []),
  { id: "contact", label: "Contact", href: "/#contact" },
];

/* One white card on the grey page. Contact top left, nav top right with the
   current item struck through, the drawing standing on the bottom edge,
   and a counter in the corner. */
export default function Frame({ id, current, index, total, left, right, drawing, children, compact }) {
  return (
    <Reveal as="section" id={id} className={`frame ${compact ? "frame-preview" : ""}`}>
      {!compact && (
      <header className="flex flex-col-reverse sm:flex-row justify-between gap-4 sm:gap-6 items-start">
        <div className="small leading-[1.25]">
          <a href={`mailto:${profile.email}`} className="block hover:underline">
            {profile.email}
          </a>
          <a href={profile.github} className="block hover:underline">
            @{profile.githubUser}
          </a>
          <span className="block">{profile.location}, AU</span>
        </div>
        <nav className="flex flex-wrap sm:justify-end gap-x-4 gap-y-1 small uppercase">
          {nav.map((n) => (
            <a
              key={n.id}
              href={n.href}
              className={n.id === current ? "line-through decoration-[1.5px]" : "hover:line-through"}
            >
              {n.label}
            </a>
          ))}
        </nav>
      </header>
      )}

      {children ? (
        <div className="flex-1 pt-14 pb-10">{children}</div>
      ) : (
        <div className={`frame-body ${drawing ? "" : "frame-body--two"}`}>
          <div className="frame-left">{left}</div>
          {drawing && <div className="frame-art">{drawing}</div>}
          <div className="frame-right">{right}</div>
        </div>
      )}

      {!compact && (
      <footer className="flex justify-between items-end gap-6 small uppercase">
        <span>
          © {new Date().getFullYear()} {profile.name}
          <a href={profile.linkedin} className="underline underline-offset-2 ml-4">
            LinkedIn
          </a>
        </span>
        {index && (
          <span className="tabular-nums">
            {index} / {total}
          </span>
        )}
      </footer>
      )}
    </Reveal>
  );
}

/* The staircase list: each line steps in a little further. */
export function Stair({ items, step = 14 }) {
  return (
    <ul className="stair">
      {items.map((item, i) => (
        <li key={i} style={{ paddingLeft: i * step }}>
          {item}
        </li>
      ))}
    </ul>
  );
}

// The home staircase, as a clickable index: each line jumps to its part of the site.
export function Index({ items, step = 14 }) {
  return (
    <ul className="stair stair--index">
      {items.map(({ label, href, to }, i) => (
        <li key={label} style={{ paddingLeft: i * step }}>
          {href ? (
            <a href={href} className="index-link group">
              <span className="group-hover:line-through">{label}</span>
              <span className="index-to">{to}</span>
            </a>
          ) : (
            label
          )}
        </li>
      ))}
    </ul>
  );
}

export function Label({ children, as: Tag = "h2" }) {
  return <Tag className="label">{children}</Tag>;
}

// The door from a preview card into its full page.
export function Explore({ href, children }) {
  return (
    <a href={href} className="explore">
      {children} <span aria-hidden="true">→</span>
    </a>
  );
}

export function Ext({ href, children, className = "" }) {
  const external = href?.startsWith("http");
  return (
    <a
      href={href}
      {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
      className={`hover:line-through ${className}`}
    >
      {children}
    </a>
  );
}
