import { NextRequest } from "next/server";
import { createSseResponse } from "@/app/api/_sse";
import { hasSessionCookie } from "@/app/lib/authCookie";
import { assessmentRunChannel } from "@/app/lib/store/assessmentRunStore";
import type { ChannelEvent } from "@/app/lib/types/eventChannel";
import type { AssessmentRunEvent } from "@/app/lib/types/assessment";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_IDS = 50;
const RUN_ID = /^[\w-]{1,64}$/;

export async function GET(request: NextRequest) {
  if (!hasSessionCookie(request)) {
    return new Response("unauthorized", { status: 401 });
  }
  const ids = [
    ...new Set(
      (request.nextUrl.searchParams.get("ids") ?? "")
        .split(",")
        .filter((id) => RUN_ID.test(id)),
    ),
  ];
  if (ids.length === 0 || ids.length > MAX_IDS) {
    return new Response("ids_invalid", { status: 400 });
  }

  return createSseResponse(request, (send) => {
    const sendRun = ({ seq, data }: ChannelEvent<AssessmentRunEvent>) =>
      send("run", data, seq);
    const unsubscribes = ids.map((id) =>
      assessmentRunChannel.subscribe(id, sendRun),
    );

    const lastSeenId = Number(request.headers.get("last-event-id"));
    if (lastSeenId) {
      ids
        .flatMap((id) => assessmentRunChannel.after(id, lastSeenId))
        .sort((a, b) => a.seq - b.seq)
        .forEach(sendRun);
    }
    return () => unsubscribes.forEach((unsubscribe) => unsubscribe());
  });
}
