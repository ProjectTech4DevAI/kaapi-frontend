import { NextRequest, NextResponse } from "next/server";
import { assessmentRunChannel } from "@/app/lib/store/assessmentRunStore";
import { isWebhookAuthorized } from "@/app/lib/webhookCallback";
import type { AssessmentRunEvent } from "@/app/lib/types/assessment";

const HEAD_BYTES = 8 * 1024;
const DATA_START = /"data"\s*:\s*\{/;
const RUN_ID = /"assessment_id"\s*:\s*"?([\w-]{1,64})/;
const RUN_STATUS = /"status"\s*:\s*"(\w{1,32})"/;

// The callback carries every result row, so only its head is kept.
async function readHead(body: ReadableStream<Uint8Array> | null) {
  if (!body) return "";
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let head = "";
  let budget = HEAD_BYTES;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    if (budget <= 0) continue;
    head += decoder.decode(value.subarray(0, budget), { stream: true });
    budget -= value.byteLength;
  }
  return head;
}

function parseRunEvent(head: string): AssessmentRunEvent | null {
  const start = DATA_START.exec(head);
  if (!start) return null;
  const data = head.slice(start.index + start[0].length);
  const id = RUN_ID.exec(data)?.[1];
  return id
    ? { assessment_id: id, status: RUN_STATUS.exec(data)?.[1] ?? "" }
    : null;
}

export async function POST(request: NextRequest) {
  try {
    if (!isWebhookAuthorized(request)) {
      return NextResponse.json(
        { success: false, error: "unauthorized" },
        { status: 401 },
      );
    }
    const event = parseRunEvent(await readHead(request.body));
    if (!event) {
      return NextResponse.json(
        { success: false, error: "invalid_payload" },
        { status: 400 },
      );
    }
    assessmentRunChannel.publish(event.assessment_id, event);
    return NextResponse.json({ success: true, data: { received: true } });
  } catch (error) {
    console.error("assessment webhook error:", error);
    return NextResponse.json(
      {
        success: false,
        error:
          error instanceof Error ? error.message : "webhook_processing_failed",
      },
      { status: 500 },
    );
  }
}
