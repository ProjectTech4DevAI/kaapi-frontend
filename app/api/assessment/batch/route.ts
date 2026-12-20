import { NextRequest } from "next/server";
import {
  proxyErrorResponse,
  proxyJsonResponse,
  withQueryParams,
} from "@/app/api/_routeProxy";
import { buildWebhookCallbackUrl } from "@/app/lib/webhookCallback";

const BATCH_ENDPOINT = "/api/v1/assessments";

function callbackUrl(request: NextRequest): string | undefined {
  try {
    const url = buildWebhookCallbackUrl(request, "/api/webhooks/assessment");
    if (!url.startsWith("https://"))
      throw new Error("WEBHOOK_URL is not https");
    return url;
  } catch (error) {
    console.warn(
      "Assessment webhook is not configured; run status updates on page load only:",
      error instanceof Error ? error.message : error,
    );
    return undefined;
  }
}

export async function GET(request: NextRequest) {
  try {
    const queryParams = new URLSearchParams(request.nextUrl.searchParams);
    return await proxyJsonResponse(
      request,
      withQueryParams(BATCH_ENDPOINT, queryParams),
      { method: "GET" },
    );
  } catch (error: unknown) {
    return proxyErrorResponse("Assessment batch list proxy error:", error);
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    return await proxyJsonResponse(request, BATCH_ENDPOINT, {
      method: "POST",
      body: JSON.stringify({ ...body, callback_url: callbackUrl(request) }),
    });
  } catch (error: unknown) {
    return proxyErrorResponse("Assessment batch create proxy error:", error);
  }
}
