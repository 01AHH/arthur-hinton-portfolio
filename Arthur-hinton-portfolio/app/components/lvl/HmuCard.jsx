"use client";

import { useState } from "react";

/* The sign-off: a little terminal with a tab per invitation. Each one
   writes the email for you. */
export default function HmuCard({ email, options }) {
  const [i, setI] = useState(0);
  const o = options[i];
  const href = `mailto:${email}?subject=${encodeURIComponent(o.subject)}`;
  return (
    <div className="lvl-term">
      <div className="lvl-term-bar" aria-hidden="true">
        <i />
        <i />
        <i />
      </div>
      <div className="lvl-term-tabs" role="tablist" aria-label="What we could do">
        {options.map((x, k) => (
          <button key={x.tab} type="button" role="tab" aria-selected={k === i} onClick={() => setI(k)}>
            {x.tab}
          </button>
        ))}
      </div>
      <pre className="lvl-term-body" role="tabpanel">
        <code>
          <span className="lvl-term-dim">$</span> hmu --{o.tab.toLowerCase()}
          {"\n"}
          {o.lines.map((l) => (
            <span key={l}>
              <span className="lvl-term-dim">›</span> {l}
              {"\n"}
            </span>
          ))}
          <span className="lvl-term-ok">✓</span> {o.ok}
          <span className="lvl-term-cursor" aria-hidden="true" />
        </code>
      </pre>
      <a href={href} className="lvl-btn lvl-btn-accent">
        Send it <span aria-hidden="true">→</span>
      </a>
    </div>
  );
}
