import { NextRequest } from "next/server";
import { createSseResponse } from "@/app/api/_sse";
import { apiClient } from "@/app/lib/apiClient";
import { hasSessionCookie } from "@/app/lib/authCookie";
import { RUN_STREAM_MAX_IDS } from "@/app/lib/assessment/constants";
import { assessmentRunChannel } from "@/app/lib/store/assessmentRunStore";
import type { ChannelEvent } from "@/app/lib/types/eventChannel";
import type { AssessmentRunEvent } from "@/app/lib/types/assessment";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const RUN_ID = /^[\w-]{1,64}$/;

// Role cookie is unsigned, so the backend confirms access to every run.
async function runAccessStatus(request: NextRequest, ids: string[]) {
  const statuses = await Promise.all(
    ids.map((id) =>
      apiClient(request, `/api/v1/assessments/${id}`, { method: "GET" }).then(
        ({ status }) => status,
        () => 503,
      ),
    ),
  );
  if (statuses.some((status) => status >= 500)) return 503;
  return statuses.every((status) => status < 300) ? 200 : 401;
}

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
  if (ids.length === 0 || ids.length > RUN_STREAM_MAX_IDS) {
    return new Response("ids_invalid", { status: 400 });
  }
  const access = await runAccessStatus(request, ids);
  if (access !== 200) {
    return new Response(access === 503 ? "unavailable" : "unauthorized", {
      status: access,
    });
  }

  return createSseResponse(request, (send) => {
    const sendRun = ({ seq, data }: ChannelEvent<AssessmentRunEvent>) =>
      send("run", data, seq);
    const unsubscribes = ids.map((id) =>
      assessmentRunChannel.subscribe(id, sendRun),
    );

    // Reconnects replay from the cursor; fresh connections get each run's latest event.
    const lastSeenId = Number(request.headers.get("last-event-id"));
    ids
      .flatMap((id) => {
        const events = assessmentRunChannel.after(id, lastSeenId || 0);
        return lastSeenId ? events : events.slice(-1);
      })
      .sort((a, b) => a.seq - b.seq)
      .forEach(sendRun);
    return () => unsubscribes.forEach((unsubscribe) => unsubscribe());
  });
}
