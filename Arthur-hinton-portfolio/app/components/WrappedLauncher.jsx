"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import Wrapped from "./Wrapped";

const short = (v) => (v >= 1e9 ? `${(v / 1e9).toFixed(1)}B` : v >= 1e6 ? `${Math.round(v / 1e6)}M` : v.toLocaleString("en-AU"));

// one line of the year's headline numbers under the banner title
const wrappedTeaser = (f, x) =>
  [`${f.km.toLocaleString("en-AU")} km`, x.tokens && `${short(x.tokens.total)} tokens`, x.projects && `${x.projects.length} projects`]
    .filter(Boolean)
    .join(" · ");

/* The button that opens Wrapped as a pop-up. Links to /#wrapped (and the old
   /wrapped page, which redirects there) open it straight away. */
export default function WrappedLauncher({ facts, extras, variant = "banner" }) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const check = () => location.hash === "#wrapped" && setOpen(true);
    check();
    window.addEventListener("hashchange", check);
    return () => window.removeEventListener("hashchange", check);
  }, []);

  const close = () => {
    setOpen(false);
    if (location.hash === "#wrapped") history.replaceState(null, "", location.pathname + location.search);
  };

  return (
    <>
      {variant === "ghost" ? (
        <button type="button" className="lvl-btn lvl-btn-ghost" onClick={() => setOpen(true)}>
          <span className="lvl-play" aria-hidden="true">▶</span> {facts.year}, wrapped
        </button>
      ) : (
      <button type="button" className="wrapped-banner" onClick={() => setOpen(true)}>
        <span className="wrapped-banner-play" aria-hidden="true">▶</span>
        <span>
          See Arthur's {facts.year}, wrapped
          <em>{wrappedTeaser(facts, extras)}</em>
        </span>
        <span className="wrapped-banner-go" aria-hidden="true">Watch →</span>
      </button>
      )}
      {open && createPortal(<Wrapped facts={facts} extras={extras} onClose={close} />, document.body)}
    </>
  );
}
