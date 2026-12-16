import crypto from "node:crypto";

/* The heatmap is behind a password (HEATMAP_PASSWORD, set in .env.local and
   in the host's environment settings). Entering it sets an httpOnly cookie holding a
   hash of the password, so changing the password signs everyone out. With no
   password set, the map stays locked. */

export const COOKIE = "ah-heatmap";

export const hashOf = (pw) => crypto.createHash("sha256").update(`ah-heatmap:${pw}`).digest("hex");

/* The hash a valid cookie must hold, or null when no password is set. */
export function passToken() {
  const pw = process.env.HEATMAP_PASSWORD;
  return pw ? hashOf(pw) : null;
}

export function same(a, b) {
  const x = Buffer.from(String(a ?? ""));
  const y = Buffer.from(String(b ?? ""));
  return x.length === y.length && crypto.timingSafeEqual(x, y);
}
