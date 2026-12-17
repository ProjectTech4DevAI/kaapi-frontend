import { NextRequest, NextResponse } from "next/server";
import { isWebhookAuthorized } from "@/app/lib/webhookCallback";
import type { EvaluationIterationReportPublic } from "@/app/lib/types/evaluationIteration";

/**
 * POST /api/webhooks/evaluation-iteration?secret_value=…
 * The backend requires a callback URL to start a loop and posts the final
 * report here once the loop stops. The report is only acknowledged: each
 * round is an evaluation run, so results are read in the Evaluations tab.
 */
export async function POST(request: NextRequest) {
  try {
    if (!isWebhookAuthorized(request)) {
      return NextResponse.json(
        { success: false, error: "unauthorized" },
        { status: 401 },
      );
    }
    const body = (await request.json()) as {
      data?: EvaluationIterationReportPublic;
    };
    if (typeof body.data?.iteration_run_id !== "number") {
      return NextResponse.json(
        { success: false, error: "invalid_payload" },
        { status: 400 },
      );
    }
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
