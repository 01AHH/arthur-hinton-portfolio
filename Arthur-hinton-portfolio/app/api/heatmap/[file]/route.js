import fs from "node:fs/promises";
import path from "node:path";
import { NextResponse } from "next/server";
import { COOKIE, passToken, same } from "../../../lib/heatmap-auth";

export const dynamic = "force-dynamic";

/* Serves the heatmap data (private/heatmap/*.json) only to visitors who have
   unlocked it. The files are outside public/, so there is no other way in. */
export async function GET(req, { params }) {
  const token = passToken();
  if (!token || !same(req.cookies.get(COOKIE)?.value, token)) {
    return NextResponse.json({ locked: true }, { status: 401 });
  }
  if (!/^(index|region-\d+)\.json$/.test(params.file)) {
    return NextResponse.json({ error: "not found" }, { status: 404 });
  }
  try {
    const body = await fs.readFile(path.join(process.cwd(), "private", "heatmap", params.file), "utf8");
    return new NextResponse(body, {
      headers: { "Content-Type": "application/json", "Cache-Control": "private, no-store" },
    });
  } catch {
    return NextResponse.json({ error: "not found" }, { status: 404 });
  }
}
