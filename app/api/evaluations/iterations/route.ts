import { NextRequest, NextResponse } from "next/server";
import { apiClient } from "@/app/lib/apiClient";
import { buildWebhookCallbackUrl } from "@/app/lib/webhookCallback";
import type { EvaluationIterationCreatePayload } from "@/app/lib/types/evaluationIteration";

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as EvaluationIterationCreatePayload;
    const callbackUrl = buildWebhookCallbackUrl(
      request,
      "/api/webhooks/evaluation-iteration",
    );

    const payload: Record<string, unknown> = {
      dataset_id: body.dataset_id,
      experiment_name: body.experiment_name,
      config_id: body.config_id,
      config_version: body.config_version,
      callback_url: callbackUrl,
    };
    if (typeof body.max_rounds === "number") {
      payload.max_rounds = body.max_rounds;
    }

    const { status, data } = await apiClient(
      request,
      "/api/v2/evaluations/iterations",
      {
        method: "POST",
        body: JSON.stringify(payload),
      },
    );

    return NextResponse.json(data ?? { error: "Backend error" }, { status });
  } catch (error: unknown) {
    console.error("evaluation-iteration proxy error:", error);
    return NextResponse.json(
      {
        success: false,
        error:
          error instanceof Error
            ? error.message
            : "Failed to start iteration loop",
      },
      { status: 500 },
    );
  }
}
