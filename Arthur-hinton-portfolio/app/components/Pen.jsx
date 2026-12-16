/* Hand-drawn pen marks that draw themselves in when their frame arrives.
   They sit on top of real content: an outline around a photo, an underline
   or a loop around a word. */

const stroke = {
  fill: "none",
  stroke: "var(--ink)",
  strokeLinecap: "round",
  strokeLinejoin: "round",
};

function Mark({ d, viewBox = "0 0 100 100", delay = 0, width = 1.6, className = "" }) {
  return (
    <svg
      viewBox={viewBox}
      preserveAspectRatio="none"
      aria-hidden="true"
      className={`pen pointer-events-none absolute overflow-visible ${className}`}
    >
      <path d={d} pathLength={1} style={{ ...stroke, strokeWidth: width, "--d": `${delay}s` }} />
    </svg>
  );
}

/* A slightly wobbly underline, drawn left to right. */
export function Underline({ children, delay = 0.6 }) {
  return (
    <span className="relative inline-block">
      {children}
      <Mark
        delay={delay}
        viewBox="0 0 100 8"
        className="left-[-2%] w-[104%] -bottom-[7px] h-[8px]"
        d="M 1 4.5 C 20 3, 35 6, 55 4 S 85 2.8, 99 3.8"
      />
    </span>
  );
}

/* A loose loop around a word, like circling it on paper. */
export function Circle({ children, delay = 0.9 }) {
  return (
    <span className="relative inline-block px-1">
      {children}
      <Mark
        delay={delay}
        className="-inset-x-[10px] -inset-y-[7px] w-[calc(100%+20px)] h-[calc(100%+14px)]"
        viewBox="0 0 60 30"
        d="M 37 2 C 18 0, 1 5, 2.5 15.5 C 3.5 26, 31 30, 50 26.5 C 62 23, 60 8, 44 3.5 C 38 2, 29 2, 23 3"
      />
    </span>
  );
}

/* A real photo: a pen line traces its outline first, then the photo
   wipes up into place inside it. */
export function PenPhoto({ src, alt, caption }) {
  return (
    <figure className="pen-photo relative mx-auto w-fit">
      <div className="relative">
        <img src={src} alt={alt} className="block h-[360px] sm:h-[460px] w-auto rounded-[4px] object-cover" />
        <Mark
          width={1.8}
          delay={0}
          viewBox="0 0 325 478"
          className="-inset-[9px] w-[calc(100%+18px)] h-[calc(100%+18px)]"
          d="M 4 7 C 90 3, 220 5, 320 2.5 C 322 120, 320.5 340, 322 474 C 220 476, 100 473, 3 475.5 C 1.5 350, 4.5 130, 2 11"
        />
      </div>
      {caption && <figcaption className="small uppercase mt-4 text-center">{caption}</figcaption>}
    </figure>
  );
}
