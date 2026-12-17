import "server-only";

import { NextRequest, NextResponse } from "next/server";
import { hasSessionCookie } from "@/app/lib/authCookie";

// Streams a signed run file for browsers the bucket's CORS policy blocks.
// Only signed-in callers and the exact bucket hosts in ASSESSMENT_FILE_HOSTS
// are allowed, so this never becomes an open proxy.
function allowedHosts(): string[] {
  return (process.env.ASSESSMENT_FILE_HOSTS ?? "")
    .split(",")
    .map((host) => host.trim().toLowerCase())
    .filter(Boolean);
}

function isAllowed(target: URL): boolean {
  return (
    target.protocol === "https:" &&
    allowedHosts().includes(target.hostname.toLowerCase())
  );
}

// The body is only read as text; a fixed type keeps upstream HTML or script
// from ever rendering on this origin.
const SAFE_HEADERS = {
  "Content-Type": "text/plain; charset=utf-8",
  "X-Content-Type-Options": "nosniff",
  "Content-Disposition": "attachment",
  "Content-Security-Policy": "sandbox",
  "Cache-Control": "private, no-store",
};

export async function GET(request: NextRequest) {
  if (!hasSessionCookie(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const raw = request.nextUrl.searchParams.get("url");
  let target: URL;
  try {
    target = new URL(raw ?? "");
  } catch {
    return NextResponse.json({ error: "Invalid url" }, { status: 400 });
  }
  if (!isAllowed(target)) {
    return NextResponse.json({ error: "Host not allowed" }, { status: 403 });
  }

  try {
    const upstream = await fetch(target, { redirect: "error" });
    return new Response(upstream.body, {
      status: upstream.status,
      headers: SAFE_HEADERS,
    });
  } catch (error: unknown) {
    console.error("Assessment file proxy error:", error);
    return NextResponse.json({ error: "Fetch failed" }, { status: 502 });
  }
}
