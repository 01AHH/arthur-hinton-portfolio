import { profile } from "../data/site";

/* The site is four levels deep. Each level is its own world, but the nav
   is the same everywhere, so you always know where you are. */
export const levels = [
  { id: "home", label: "A.H.", href: "/" },
  { id: "work", label: "Work", href: "/work" },
  { id: "writing", label: "Writing", href: "/writing" },
  { id: "projects", label: "Projects", href: "/projects" },
];

export function levelOf(id) {
  const i = levels.findIndex((l) => l.id === id);
  return i < 0 ? null : String(i + 1).padStart(2, "0");
}

export function nextLevel(id) {
  const i = levels.findIndex((l) => l.id === id);
  return levels[i + 1] ?? null;
}

export default function WorldNav({ current, className = "" }) {
  return (
    <header className={`world-nav ${className}`}>
      <div className="leading-[1.25]">
        <a href={`mailto:${profile.email}`} className="block hover:line-through">
          {profile.email}
        </a>
        <span className="block opacity-60">
          Level {levelOf(current)} / {String(levels.length).padStart(2, "0")}
        </span>
      </div>
      <nav className="flex flex-wrap justify-end gap-x-4 gap-y-1 uppercase">
        {levels.map((l) => (
          <a
            key={l.id}
            href={l.href}
            className={l.id === current ? "line-through decoration-[1.5px]" : "hover:line-through"}
          >
            {l.label}
          </a>
        ))}
        <a href="/#contact" className="hover:line-through">
          Contact
        </a>
      </nav>
    </header>
  );
}
