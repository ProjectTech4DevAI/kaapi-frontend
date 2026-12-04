import { randomUUID } from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { apiClient } from "@/app/lib/apiClient";
import { buildWebhookCallbackUrl } from "@/app/lib/webhookCallback";
import type {
  EvaluationIterationCreatePayload,
  EvaluationIterationRunImmediatePublic,
} from "@/app/lib/types/evaluationIteration";

/**
 * POST /api/evaluations/iterations
 * Starts a self-driving eval -> improve-prompt -> eval loop. The backend
 * answers 202 immediately and delivers the round-by-round report to our
 * webhook once the loop stops.
 *
 * A fresh watch token is baked into the callback URL and returned to the
 * caller, so only the browser that started the loop can read its report.
 */
export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as EvaluationIterationCreatePayload;
    const watchToken = randomUUID();

    const callbackUrl = `${buildWebhookCallbackUrl(
      request,
      "/api/webhooks/evaluation-iteration",
    )}&watch_token=${watchToken}`;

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

    if (status === 202 && data && typeof data === "object") {
      const envelope = data as {
        success?: boolean;
        data?: EvaluationIterationRunImmediatePublic;
      };
      if (envelope.data?.iteration_run_id !== undefined) {
        return NextResponse.json(
          {
            ...envelope,
            data: { ...envelope.data, watch_token: watchToken },
          },
          { status },
        );
      }
    }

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
