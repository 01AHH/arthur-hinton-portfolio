"use client";

import { useCallback, useEffect, useRef, useState } from "react";

/* Level 0: the front door. A plain paper page, one sentence and a hand-drawn
   stick figure running on the spot, which you can play: space or a tap jumps
   the obstacles. Press Enter (or the button, or scroll) and it
   sprints off, an ink curtain sweeps up and the full site builds itself in
   underneath.

   It plays every time the homepage loads. A link to a section (/#exercise)
   skips it: the inline script below hides it before the first paint, so
   there's no flash. The logo in the top bar brings it back. The site's content is in the page the
   whole time, for search engines and for anyone without JavaScript. */

const SKIP = `try{if(location.hash)document.documentElement.classList.add("entered")}catch(e){}`;

// running cycle, facing right: [front arm, back arm, front leg, back leg], each shoulder/hip > elbow/knee > hand/foot
const POSES = [
  // stride: front leg reaching, back leg kicking up
  {
    y: 0,
    arms: ["M103 68 L117 82 L128 72", "M103 68 L90 86 L80 99"],
    legs: ["M97 108 L113 132 L125 158", "M97 108 L84 133 L66 143"],
  },
  // flight: knees tucked, off the ground
  {
    y: -6,
    arms: ["M103 68 L112 86 L121 92", "M103 68 L95 86 L99 101"],
    legs: ["M97 108 L111 126 L104 146", "M97 108 L93 131 L78 138"],
  },
  // stride, other side
  {
    y: 0,
    arms: ["M103 68 L90 86 L82 100", "M103 68 L118 81 L127 71"],
    legs: ["M97 108 L84 132 L70 148", "M97 108 L114 131 L127 157"],
  },
  // flight, other side
  {
    y: -6,
    arms: ["M103 68 L95 86 L100 101", "M103 68 L112 86 L121 92"],
    legs: ["M97 108 L92 131 L79 139", "M97 108 L110 127 L103 147"],
  },
];

// obstacles, drawn upwards from the ground (y = 0 is the ground, negative is up): [width, height, path]
const SCALE = 1.4; // obstacles are drawn small and scaled up to suit the runner
const OBSTACLES = [
  [26, 18, "M0 0 C 2 -12, 10 -18, 16 -17 C 24 -15, 27 -6, 26 0 Z"], // rock
  [22, 34, "M3 0 L3 -34 M19 0 L19 -34 M0 -30 L22 -30 M0 -21 L22 -21"], // hurdle
  [24, 30, "M0 0 L24 0 M5 0 L11 -28 Q 12 -31, 13 -28 L19 0 M7.5 -9 L16.5 -9 M9 -17 L15 -17"], // traffic cone
  [
    44,
    20,
    "M0 0 C 1 -11, 8 -16, 14 -15 C 21 -13, 23 -5, 22 0 Z M20 0 C 22 -14, 31 -20, 37 -19 C 44 -16, 45 -6, 44 0 Z",
  ], // two rocks
];
const GROUND = 162;
const GRAVITY = 2600; // viewBox units a second, squared
const JUMP = 640; // take-off speed
const START_SPEED = 270;
const RUNNER = { left: 90, right: 120, top: 32 }; // the runner's body, for collisions

/* The runner is a little game: jump the obstacles, see how far you get. */
function Runner({ leaving }) {
  const [, frame] = useState(0); // re-render each animation frame while playing
  const game = useRef({
    mode: "idle",
    y: 0,
    vy: 0,
    speed: START_SPEED,
    dist: 0,
    obstacles: [],
    next: 1.2,
    best: 0,
  });
  const raf = useRef(0);

  useEffect(() => {
    try {
      game.current.best = Number(localStorage.getItem("ah-run-best")) || 0;
    } catch {}
    frame((n) => n + 1);
  }, []);

  const loop = useCallback(() => {
    let last = performance.now();
    const step = (now) => {
      const g = game.current;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (g.mode !== "playing") return;
      // the jump
      if (g.y < 0 || g.vy < 0) {
        g.vy += GRAVITY * dt;
        g.y = Math.min(0, g.y + g.vy * dt);
        if (g.y === 0) g.vy = 0;
      }
      // the world moving past
      g.speed = Math.min(560, g.speed + 9 * dt);
      g.dist += (g.speed * dt) / 25; // metres
      g.next -= dt;
      if (g.next <= 0) {
        const kind = Math.floor(Math.random() * (g.dist > 250 ? 4 : 3));
        g.obstacles.push({ x: 660, kind });
        // the gap always leaves room to land and jump again
        g.next = 0.75 + Math.random() * 1.1 + 200 / g.speed;
      }
      for (const o of g.obstacles) o.x -= g.speed * dt;
      g.obstacles = g.obstacles.filter((o) => o.x > -60);
      // did we hit one? (a few units of grace on each side)
      const feet = GROUND + g.y;
      for (const o of g.obstacles) {
        const w = OBSTACLES[o.kind][0] * SCALE;
        const h = OBSTACLES[o.kind][1] * SCALE;
        if (
          o.x + 4 < RUNNER.right &&
          o.x + w - 4 > RUNNER.left &&
          feet > GROUND - h + 4
        ) {
          g.mode = "down";
          if (g.dist > g.best) {
            g.best = g.dist;
            try {
              localStorage.setItem("ah-run-best", String(Math.round(g.best)));
            } catch {}
          }
        }
      }
      frame((n) => n + 1);
      if (g.mode === "playing") raf.current = requestAnimationFrame(step);
    };
    raf.current = requestAnimationFrame(step);
  }, []);

  const jump = useCallback(() => {
    const g = game.current;
    if (g.mode === "idle" || g.mode === "down") {
      Object.assign(g, {
        mode: "playing",
        y: 0,
        vy: -JUMP,
        speed: START_SPEED,
        dist: 0,
        obstacles: [],
        next: 1,
      });
      cancelAnimationFrame(raf.current);
      loop();
    } else if (g.y === 0) {
      g.vy = -JUMP;
    }
    frame((n) => n + 1);
  }, [loop]);

  useEffect(() => {
    const key = (e) => {
      if (e.key === " " || e.key === "ArrowUp" || e.key === "w") {
        e.preventDefault();
        jump();
      }
    };
    window.addEventListener("keydown", key);
    return () => {
      window.removeEventListener("keydown", key);
      cancelAnimationFrame(raf.current);
    };
  }, [jump]);

  const g = game.current;
  const air = g.y < 0;
  const km = (m) => (m / 1000).toFixed(2);
  const state = [
    leaving && "is-leaving",
    air && "is-air",
    g.mode === "down" && "is-down",
    g.mode === "playing" && "is-playing",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <div className="intro-game">
      <svg
        className={`intro-fig ${state}`}
        viewBox="0 0 640 186"
        role="img"
        aria-label="A stick figure running. Press space to jump the obstacles."
        onPointerDown={(e) => {
          e.preventDefault();
          jump();
        }}
        style={{ "--rush": `${(70 / g.speed).toFixed(3)}s` }}
      >
        <defs>
          {/* a slightly different wobble every few frames, so the lines "boil" like a hand-drawn cartoon */}
          <filter id="intro-boil">
            <feTurbulence
              type="fractalNoise"
              baseFrequency="0.035"
              numOctaves="2"
              seed="1"
            >
              <animate
                attributeName="seed"
                values="1;4;7;2"
                dur="0.5s"
                calcMode="discrete"
                repeatCount="indefinite"
              />
            </feTurbulence>
            <feDisplacementMap in="SourceGraphic" scale="3.2" />
          </filter>
        </defs>
        <g filter="url(#intro-boil)" className="intro-ink">
          <path
            className="intro-draw"
            d="M8 162 C 120 160, 220 164, 330 161 S 520 163, 632 160"
          />
          <g className="intro-dashes">
            <path d="M40 172 l14 0 M140 170 l9 0 M240 173 l16 0 M350 171 l12 0 M450 172 l10 0 M560 170 l14 0 M660 172 l12 0 M740 171 l9 0" />
          </g>
          {g.obstacles.map((o, k) => (
            <path
              key={k}
              d={OBSTACLES[o.kind][2]}
              transform={`translate(${o.x.toFixed(1)} ${GROUND}) scale(${SCALE})`}
              vectorEffect="non-scaling-stroke"
            />
          ))}
          <g transform={`translate(0 ${g.y.toFixed(1)})`}>
            <g className="intro-runner">
              <g className="intro-body">
                {POSES.map((p, k) => (
                  <g
                    key={k}
                    className={`intro-pose intro-pose-${k}`}
                    transform={`translate(0 ${p.y})`}
                  >
                    <circle cx="106" cy="44" r="13" />
                    <path d="M104 57 L97 108" />
                    {[...p.arms, ...p.legs].map((d) => (
                      <path key={d} d={d} />
                    ))}
                  </g>
                ))}
              </g>
            </g>
          </g>
        </g>
      </svg>
      <p className="intro-score" aria-live="polite">
        {g.mode === "idle" && (
          <>
            <span className="intro-desk">Space to jump</span>
            <span className="intro-touch">Tap the runner to jump</span>
          </>
        )}
        {g.mode === "playing" && <>{km(g.dist)} km</>}
        {g.mode === "down" && (
          <>
            Down at {km(g.dist)} km. <span className="intro-desk">Space</span>
            <span className="intro-touch">Tap</span> to go again
          </>
        )}
        {g.best > 0 && (
          <span className="intro-best"> · Best {km(g.best)} km</span>
        )}
      </p>
    </div>
  );
}

export default function Intro({ name, line, statement, place }) {
  const [state, setState] = useState("idle"); // idle → leaving → gone
  const done = useRef(false);

  const enter = useCallback(() => {
    if (done.current) return;
    done.current = true;
    const quick = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    setState("leaving");
    document.documentElement.classList.add("arriving");
    setTimeout(
      () => {
        setState("gone");
        document.documentElement.classList.add("entered");
        window.scrollTo(0, 0);
      },
      quick ? 250 : 1500,
    );
    setTimeout(
      () => document.documentElement.classList.remove("arriving"),
      quick ? 300 : 3200,
    );
  }, []);

  // the logo in the top bar sends "intro:show" to come back to the front door
  useEffect(() => {
    const show = () => {
      done.current = false;
      document.documentElement.classList.remove("entered", "arriving");
      document.documentElement.classList.add("intro-on");
      window.scrollTo(0, 0);
      setState("idle");
    };
    window.addEventListener("intro:show", show);
    return () => window.removeEventListener("intro:show", show);
  }, []);

  useEffect(() => {
    if (document.documentElement.classList.contains("entered")) {
      done.current = true;
      setState("gone");
    } else {
      document.documentElement.classList.add("intro-on");
    }
    const key = (e) => {
      if (e.key === "Enter" && !done.current) {
        e.preventDefault();
        enter();
      }
    };
    const wheel = (e) => e.deltaY > 8 && !done.current && enter();
    let touchY = null;
    const tStart = (e) => (touchY = e.touches[0].clientY);
    const tMove = (e) =>
      touchY !== null && touchY - e.touches[0].clientY > 30 && enter();
    window.addEventListener("keydown", key);
    window.addEventListener("wheel", wheel, { passive: true });
    window.addEventListener("touchstart", tStart, { passive: true });
    window.addEventListener("touchmove", tMove, { passive: true });
    return () => {
      window.removeEventListener("keydown", key);
      window.removeEventListener("wheel", wheel);
      window.removeEventListener("touchstart", tStart);
      window.removeEventListener("touchmove", tMove);
    };
  }, [enter]);

  useEffect(() => {
    if (state === "gone") document.documentElement.classList.remove("intro-on");
  }, [state]);

  return (
    <>
      <script dangerouslySetInnerHTML={{ __html: SKIP }} />
      <noscript>
        <style>{`.intro{display:none}`}</style>
      </noscript>
      {state !== "gone" && (
        <div
          className={`intro ${state === "leaving" ? "is-leaving" : ""}`}
          role="region"
          aria-label="Welcome"
        >
          <header className="intro-head">
            <span className="intro-name">{name}</span>
            <span className="intro-place">{place}</span>
          </header>

          <div className="intro-body">
            <p className="intro-line">{line}</p>
            <p className="intro-statement">{statement}</p>
            <Runner leaving={state === "leaving"} />
          </div>

          <button type="button" className="intro-enter" onClick={enter}>
            <span className="intro-key" aria-hidden="true">
              <svg viewBox="0 0 96 44">
                <path
                  className="intro-draw"
                  d="M6 8 C 30 5, 66 6, 90 7 C 91 18, 90 28, 89 37 C 62 39, 34 38, 7 37 C 5 27, 6 17, 6 8 Z"
                />
              </svg>
              ↵ Enter
            </span>
            <span className="intro-enter-text">
              <span className="intro-desk">to come in</span>
              <span className="intro-touch">Tap to come in</span>
            </span>
          </button>

          <div className="intro-curtain" aria-hidden="true">
            <span>Let's go.</span>
          </div>
        </div>
      )}
    </>
  );
}
