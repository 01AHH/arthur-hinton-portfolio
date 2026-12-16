"use client";

import { useEffect, useRef } from "react";

/* A 3D scan of Arthur's head, drawn as an even grid of points.
   It comes from an iPhone Portrait photo: the camera stores a depth map and
   a cut-out of the person alongside the picture. Only those are used, never
   the picture itself. scan-depth.png holds depth (red = high byte, green = low byte,
   nearer is larger) and the cut-out (blue). Each 3x3 cell inside the
   cut-out becomes one point at its measured depth, coloured by that depth,
   so it reads as the shape of a head rather than a photo of one. */

const DEPTH_SRC = "/photos/scan-depth.png";
const GRID = 3; // one point per 3x3 pixels, on an even grid: a scan, not a photo
const DEPTH = 1.5; // how far the depth range stretches, in scene units
const SCALE = 0.0068; // pixels to scene units: sets the size of the head

// Colour comes from depth, not from the photo: far is dim, near is bright,
// and the very nearest points (nose, brow) catch the accent.
const FAR = [0.22, 0.22, 0.23];
const NEAR = [0.93, 0.91, 0.88];
const TIP = [0.78, 1.0, 0.24];

// Depth must arrive byte-for-byte, so no colour management on the way in.
async function load(src, raw) {
  const blob = await (await fetch(src)).blob();
  return createImageBitmap(blob, raw ? { colorSpaceConversion: "none", premultiplyAlpha: "none" } : {});
}

function pixels(img) {
  const c = document.createElement("canvas");
  c.width = img.width;
  c.height = img.height;
  const ctx = c.getContext("2d", { willReadFrequently: true });
  ctx.drawImage(img, 0, 0);
  return ctx.getImageData(0, 0, c.width, c.height).data;
}

function buildCloud(depthImg) {
  const W = depthImg.width;
  const H = depthImg.height;
  const dep = pixels(depthImg);
  const cx = W / 2;
  const cy = H * 0.42; // pivot around the middle of the face, not the frame

  const pos = [];
  const rgb = [];
  const start = [];
  const seed = [];
  for (let y = 0; y < H; y += GRID) {
    // the shirt fades out towards the bottom of the frame
    const fade = y < H * 0.7 ? 1 : Math.max(0, 1 - (y - H * 0.7) / (H * 0.24));
    if (fade <= 0) continue;
    for (let x = 0; x < W; x += GRID) {
      // average the cell, which also smooths away fine facial detail
      let d = 0;
      let matte = 0;
      let n = 0;
      for (let oy = 0; oy < GRID && y + oy < H; oy++) {
        for (let ox = 0; ox < GRID && x + ox < W; ox++) {
          const i = ((y + oy) * W + x + ox) * 4;
          d += (dep[i] * 256 + dep[i + 1]) / 65535;
          matte += dep[i + 2] / 255;
          n++;
        }
      }
      d /= n;
      matte /= n;
      if (matte < 0.5) continue;
      if (fade < 1 && Math.random() > fade) continue;

      const px = x + GRID / 2;
      const py = y + GRID / 2;
      pos.push((px - cx) * SCALE, -(py - cy) * SCALE, (d - 0.62) * DEPTH);

      const t = Math.min(1, Math.max(0, (d - 0.35) / 0.55));
      const shade = (0.55 + 0.45 * fade);
      let c = FAR.map((f, k) => (f + (NEAR[k] - f) * Math.pow(t, 1.4)) * shade);
      const tip = Math.min(1, Math.max(0, (d - 0.86) / 0.14)) * 0.7;
      c = c.map((v, k) => v + (TIP[k] - v) * tip);
      rgb.push(c[0], c[1], c[2]);

      // start somewhere on a loose shell around the head
      const th = Math.random() * Math.PI * 2;
      const ph = Math.acos(2 * Math.random() - 1);
      const rad = 3 + Math.random() * 2.5;
      start.push(rad * Math.sin(ph) * Math.cos(th), rad * Math.cos(ph), rad * Math.sin(ph) * Math.sin(th));
      seed.push(Math.random());
    }
  }
  return { pos, col: rgb, start, seed };
}

/* Each project gets a shape: its app icon, re-drawn as a dot grid with a bit
   of thickness so it reads as a small 3D tile. It uses exactly as many points
   as the head, so the same dots can flow from one shape to the next. */
const ICON_RES = 64; // dots across the icon
const ICON_SIZE = 3.1; // scene units across
const ICON_DEPTH = 0.45; // thickness of the tile

async function loadImage(src) {
  const img = new Image();
  img.decoding = "async";
  img.src = src;
  await img.decode();
  return img;
}

function iconShape(img, count) {
  const R = ICON_RES;
  const c = document.createElement("canvas");
  c.width = c.height = R;
  const ctx = c.getContext("2d", { willReadFrequently: true });
  ctx.drawImage(img, 0, 0, R, R);
  const px = ctx.getImageData(0, 0, R, R).data;

  const cells = [];
  for (let y = 0; y < R; y++) {
    for (let x = 0; x < R; x++) {
      const i = (y * R + x) * 4;
      if (px[i + 3] < 140) continue;
      cells.push([x, y, px[i] / 255, px[i + 1] / 255, px[i + 2] / 255]);
    }
  }
  const pos = new Float32Array(count * 3);
  const col = new Float32Array(count * 3);
  if (!cells.length) return null;
  const s = ICON_SIZE / R;
  for (let j = 0; j < count; j++) {
    // the first pass lays one dot per cell on the front face; the rest fill
    // the tile's thickness behind it
    const front = j < cells.length;
    const [x, y, r, g, b] = cells[front ? j : Math.floor(Math.random() * cells.length)];
    const z = front ? ICON_DEPTH / 2 : ICON_DEPTH / 2 - Math.random() * ICON_DEPTH;
    pos[j * 3] = (x + 0.5 - R / 2) * s;
    pos[j * 3 + 1] = -(y + 0.5 - R / 2) * s;
    pos[j * 3 + 2] = z;
    // dark parts of an icon still need to show against the black page
    const dim = front ? 1 : 0.55;
    col[j * 3] = (0.12 + r * 0.88) * dim;
    col[j * 3 + 1] = (0.12 + g * 0.88) * dim;
    col[j * 3 + 2] = (0.12 + b * 0.88) * dim;
  }
  return { pos, col };
}

const vert = /* glsl */ `
  attribute vec3 aStart;
  attribute vec3 color;
  attribute vec3 aPosB;
  attribute vec3 aColB;
  attribute float aSeed;
  uniform float uIntro;
  uniform float uTime;
  uniform float uMix;
  uniform float uPixel;
  varying vec3 vColor;
  varying float vAlpha;

  float ease(float t) { return 1.0 - pow(1.0 - clamp(t, 0.0, 1.0), 4.0); }

  void main() {
    float t = ease((uIntro - aSeed * 0.45) / 0.55);

    // morph: each dot leaves at a slightly different moment and swings
    // out along its own curve on the way, so the shape flows rather than fades
    float m = smoothstep(0.0, 1.0, clamp((uMix - aSeed * 0.35) / 0.65, 0.0, 1.0));
    vec3 shape = mix(position, aPosB, m);
    vec3 swirl = vec3(
      sin(aSeed * 53.0 + position.y * 1.3),
      cos(aSeed * 37.0 + position.x * 1.1),
      sin(aSeed * 21.0)) * 0.55;
    shape += swirl * sin(m * 3.14159);
    vec3 shade = mix(color, aColB, m);

    vec3 p = mix(aStart, shape, t);

    // breathing drift
    p += 0.012 * vec3(
      sin(uTime * 0.9 + aSeed * 40.0),
      cos(uTime * 0.7 + aSeed * 31.0),
      sin(uTime * 0.8 + aSeed * 17.0));

    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = uPixel * (1.0 + aSeed * 0.25) * (9.0 / -mv.z);
    vColor = shade;
    vAlpha = 0.45 + 0.55 * t;
  }
`;

const frag = /* glsl */ `
  varying vec3 vColor;
  varying float vAlpha;
  void main() {
    vec2 c = gl_PointCoord - 0.5;
    float d = length(c);
    if (d > 0.5) discard;
    gl_FragColor = vec4(vColor, vAlpha * smoothstep(0.5, 0.3, d));
  }
`;

export default function Face3D({ className = "", icons = [], distance = null }) {
  const mount = useRef(null);

  useEffect(() => {
    let disposed = false;
    let cleanup = () => {};

    (async () => {
      const THREE = await import("three");
      if (disposed) return;
      const el = mount.current;
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

      const renderer = new THREE.WebGLRenderer({ antialias: false, alpha: true });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      el.appendChild(renderer.domElement);

      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 100);
      camera.position.set(0, 0, 9);

      const depthImg = await load(DEPTH_SRC, true);
      if (disposed) return;
      const cloud = buildCloud(depthImg);

      const geo = new THREE.BufferGeometry();
      geo.setAttribute("position", new THREE.Float32BufferAttribute(cloud.pos, 3));
      geo.setAttribute("color", new THREE.Float32BufferAttribute(cloud.col, 3));
      geo.setAttribute("aStart", new THREE.Float32BufferAttribute(cloud.start, 3));
      geo.setAttribute("aSeed", new THREE.Float32BufferAttribute(cloud.seed, 1));
      const count = cloud.seed.length;
      const posB = new THREE.BufferAttribute(new Float32Array(cloud.pos), 3);
      const colB = new THREE.BufferAttribute(new Float32Array(cloud.col), 3);
      geo.setAttribute("aPosB", posB);
      geo.setAttribute("aColB", colB);

      // shapes[0] is the head; shapes[k] is project k's icon once it loads
      const shapes = [{ pos: new Float32Array(cloud.pos), col: new Float32Array(cloud.col) }];
      icons.forEach((src, k) => {
        if (!src) return;
        loadImage(src)
          .then((img) => {
            if (disposed) return;
            const shape = iconShape(img, count);
            if (shape) {
              shapes[k + 1] = shape;
              pair = -1; // refresh the buffers if this shape is on screen
            }
          })
          .catch(() => {});
      });
      const shapeAt = (k) => shapes[k] || shapes[0];

      const uniforms = {
        uIntro: { value: reduce ? 1 : 0 },
        uTime: { value: 0 },
        uMix: { value: 0 },
        uPixel: { value: 2.4 * renderer.getPixelRatio() },
      };
      const mat = new THREE.ShaderMaterial({
        vertexShader: vert,
        fragmentShader: frag,
        uniforms,
        transparent: true,
        depthWrite: false,
      });
      const points = new THREE.Points(geo, mat);
      const group = new THREE.Group();
      group.add(points);
      scene.add(group);

      // size
      let offsetX = 0;
      const resize = () => {
        const w = el.clientWidth;
        const h = el.clientHeight;
        renderer.setSize(w, h, false);
        camera.aspect = w / h;
        // keep the head a sensible size on narrow screens
        camera.position.z = distance ?? (w < 700 ? 11 : 8.2);
        // on wide screens the face stands to the right of the title
        offsetX = distance === null && w >= 900 ? 1.5 : 0;
        camera.updateProjectionMatrix();
      };
      resize();
      const ro = new ResizeObserver(resize);
      ro.observe(el);

      // input: look at the cursor, drag to spin
      const target = { x: 0, y: 0 };
      let spin = 0;
      let spinVel = 0;
      let dragging = false;
      let lastX = 0;
      const onMove = (e) => {
        target.x = (e.clientX / window.innerWidth) * 2 - 1;
        target.y = (e.clientY / window.innerHeight) * 2 - 1;
        if (dragging) {
          spinVel = (e.clientX - lastX) * 0.01;
          spin += spinVel;
          lastX = e.clientX;
        }
      };
      const onDown = (e) => {
        dragging = true;
        lastX = e.clientX;
        el.setPointerCapture?.(e.pointerId);
      };
      const onUp = () => (dragging = false);
      window.addEventListener("pointermove", onMove);
      el.addEventListener("pointerdown", onDown);
      window.addEventListener("pointerup", onUp);

      // scroll position on the projects stage, 0 = the head, k = project k
      let morphTarget = window.__faceMorph || 0;
      let morph = morphTarget;
      let pair = -1;
      const onMorph = (e) => (morphTarget = e.detail);
      window.addEventListener("face:morph", onMorph);
      const setPair = (k) => {
        const a = shapeAt(k);
        const b = shapeAt(k + 1);
        geo.attributes.position.array.set(a.pos);
        geo.attributes.color.array.set(a.col);
        posB.array.set(b.pos);
        colB.array.set(b.col);
        geo.attributes.position.needsUpdate = true;
        geo.attributes.color.needsUpdate = true;
        posB.needsUpdate = true;
        colB.needsUpdate = true;
        pair = k;
      };

      const clock = new THREE.Clock();
      let raf = 0;
      const tick = () => {
        const dt = Math.min(clock.getDelta(), 0.05);
        uniforms.uTime.value += dt;
        if (uniforms.uIntro.value < 1) uniforms.uIntro.value = Math.min(1, uniforms.uIntro.value + dt * 0.42);

        // follow the scroll, softly
        morph += (morphTarget - morph) * (reduce ? 1 : 0.12);
        const k = Math.min(Math.floor(morph), shapes.length > 1 ? icons.length : 0);
        if (k !== pair) setPair(k);
        uniforms.uMix.value = Math.min(1, Math.max(0, morph - k));

        if (!dragging) {
          spinVel *= 0.94;
          spin += spinVel;
          spin *= 0.985; // drift back to facing you
        }
        const ry = target.x * 0.3 + spin;
        const rx = target.y * 0.15;
        group.rotation.y += (ry - group.rotation.y) * 0.07;
        group.rotation.x += (rx - group.rotation.x) * 0.07;
        group.position.y = 0.15 + Math.sin(uniforms.uTime.value * 0.6) * 0.04;
        group.position.x += (offsetX - group.position.x) * 0.1;

        renderer.render(scene, camera);
        raf = requestAnimationFrame(tick);
      };
      tick();

      cleanup = () => {
        cancelAnimationFrame(raf);
        ro.disconnect();
        window.removeEventListener("pointermove", onMove);
        el.removeEventListener("pointerdown", onDown);
        window.removeEventListener("pointerup", onUp);
        window.removeEventListener("face:morph", onMorph);
        geo.dispose();
        mat.dispose();
        renderer.dispose();
        renderer.domElement.remove();
      };
    })();

    return () => {
      disposed = true;
      cleanup();
    };
  }, []);

  return <div ref={mount} className={className} aria-hidden="true" />;
}
