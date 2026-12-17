import "server-only";

import { NextRequest, NextResponse } from "next/server";

// Streams a signed run file for browsers the bucket's CORS policy blocks.
// The host allowlist keeps this from becoming an open proxy.
const ALLOWED_SUFFIXES = [".amazonaws.com"];

function allowedHosts(): string[] {
  return (process.env.ASSESSMENT_FILE_HOSTS ?? "")
    .split(",")
    .map((host) => host.trim().toLowerCase())
    .filter(Boolean);
}

function isAllowed(target: URL): boolean {
  if (target.protocol !== "https:") return false;
  const host = target.hostname.toLowerCase();
  return (
    ALLOWED_SUFFIXES.some((suffix) => host.endsWith(suffix)) ||
    allowedHosts().includes(host)
  );
}

export async function GET(request: NextRequest) {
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
      headers: {
        "Content-Type":
          upstream.headers.get("content-type") ?? "application/octet-stream",
        "Cache-Control": "private, no-store",
      },
    });
  } catch (error: unknown) {
    console.error("Assessment file proxy error:", error);
    return NextResponse.json({ error: "Fetch failed" }, { status: 502 });
  }
}
