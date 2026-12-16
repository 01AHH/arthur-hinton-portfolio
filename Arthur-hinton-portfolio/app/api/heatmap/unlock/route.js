import { NextResponse } from "next/server";
import { COOKIE, hashOf, passToken, same } from "../../../lib/heatmap-auth";

export const dynamic = "force-dynamic";

export async function POST(req) {
  const token = passToken();
  let password = "";
  try {
    ({ password = "" } = await req.json());
  } catch {}
  if (!token || !same(hashOf(password), token)) {
    await new Promise((r) => setTimeout(r, 600)); // a short pause makes guessing slow
    return NextResponse.json({ ok: false }, { status: 401 });
  }
  const res = NextResponse.json({ ok: true });
  res.cookies.set(COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: new URL(req.url).protocol === "https:",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });
  return res;
}
