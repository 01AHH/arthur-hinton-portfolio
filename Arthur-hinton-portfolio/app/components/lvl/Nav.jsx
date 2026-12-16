"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

/* The top bar: clear over the hero, frosted once the page scrolls. */
export default function Nav({ name, links, cta }) {
  const [solid, setSolid] = useState(false);
  useEffect(() => {
    const on = () => setSolid(window.scrollY > 24);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);
  return (
    <header className={`lvl-nav ${solid ? "is-solid" : ""}`}>
      <div className="lvl-wrap lvl-nav-row">
        <a
          href="/"
          className="lvl-logo"
          title="Back to the start"
          onClick={(e) => {
            // on the homepage the logo brings back the front door; elsewhere it's just a link home
            if (window.location.pathname !== "/") return;
            e.preventDefault();
            window.dispatchEvent(new Event("intro:show"));
          }}
        >
          <span className="lvl-logo-mark" aria-hidden="true">
            {Array.from({ length: 9 }, (_, i) => (
              <i key={i} />
            ))}
          </span>
          {name}
        </a>
        <nav className="lvl-nav-links" aria-label="Main">
          {links.map((l) => (
            <Link key={l.href} href={l.href}>
              {l.label}
            </Link>
          ))}
        </nav>
        <a href={cta.href} className="lvl-btn lvl-btn-light lvl-btn-sm">
          {cta.label} <span aria-hidden="true">→</span>
        </a>
      </div>
    </header>
  );
}
