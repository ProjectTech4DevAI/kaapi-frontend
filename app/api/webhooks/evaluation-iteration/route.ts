import { NextRequest, NextResponse } from "next/server";
import {
  getIterationReport,
  saveIterationReport,
} from "@/app/lib/store/evaluationIterationStore";
import { isWebhookAuthorized } from "@/app/lib/webhookCallback";
import {
  MAX_WATCH_TOKENS_PER_REQUEST,
  isWatchToken,
} from "@/app/lib/utils/evaluationIteration";
import type {
  EvaluationIterationReportPublic,
  EvaluationIterationSnapshot,
} from "@/app/lib/types/evaluationIteration";

/**
 * POST /api/webhooks/evaluation-iteration?secret_value=…&watch_token=…
 * Receives the `EvaluationIterationReportPublic` callback once a loop stops.
 * The backend wraps it in the usual envelope; a failed loop arrives as
 * `success: false` with the report still in `data`.
 */
export async function POST(request: NextRequest) {
  try {
    if (!isWebhookAuthorized(request)) {
      return NextResponse.json(
        { success: false, error: "unauthorized" },
        { status: 401 },
      );
    }
    const watchToken = request.nextUrl.searchParams.get("watch_token");
    const body = (await request.json()) as {
      success?: boolean;
      data?: EvaluationIterationReportPublic;
      error?: string | null;
    };
    const report = body.data;
    if (
      !isWatchToken(watchToken) ||
      !report ||
      typeof report.iteration_run_id !== "number" ||
      typeof report.status !== "string"
    ) {
      return NextResponse.json(
        { success: false, error: "invalid_payload" },
        { status: 400 },
      );
    }
    saveIterationReport(watchToken, {
      ...report,
      error_message: report.error_message ?? body.error ?? null,
    });
    return NextResponse.json({ success: true, data: { received: true } });
  } catch (error) {
    console.error("evaluation-iteration webhook error:", error);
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

/**
 * GET /api/webhooks/evaluation-iteration?tokens=a,b,c
 * Returns the reports received so far, keyed by watch token. Tokens with no
 * report yet (loop still running) are simply absent from the map.
 */
export async function GET(request: NextRequest) {
  const raw = request.nextUrl.searchParams.get("tokens");
  if (!raw) {
    return NextResponse.json(
      { success: false, error: "tokens_required" },
      { status: 400 },
    );
  }
  const tokens = raw
    .split(",")
    .filter(isWatchToken)
    .slice(0, MAX_WATCH_TOKENS_PER_REQUEST);

  const data: Record<string, EvaluationIterationSnapshot> = {};
  for (const token of tokens) {
    const snapshot = getIterationReport(token);
    if (snapshot) data[token] = snapshot;
  }
  return NextResponse.json({ success: true, data });
}
