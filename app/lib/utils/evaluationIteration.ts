import { STORAGE_KEYS } from "@/app/lib/constants";
import type { TrackedIterationRun } from "@/app/lib/types/evaluationIteration";

/** Mirror the backend's EVAL_ITERATION_MAX_ROUNDS_DEFAULT / _HARD_CAP. */
export const ITERATION_DEFAULT_MAX_ROUNDS = 10;
export const ITERATION_MAX_ROUNDS_CAP = 25;
export const ITERATION_NAME_MIN_LENGTH = 3;

export const MAX_WATCH_TOKENS_PER_REQUEST = 50;
const MAX_TRACKED_RUNS = 50;

const WATCH_TOKEN_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isWatchToken(value: unknown): value is string {
  return typeof value === "string" && WATCH_TOKEN_REGEX.test(value);
}

export const STOP_REASON_INFO: Record<
  string,
  { label: string; description: string }
> = {
  ceiling_reached: {
    label: "Score plateaued",
    description:
      "The stop score stopped improving across consecutive rounds, so the loop ended early.",
  },
  max_rounds_reached: {
    label: "Max rounds reached",
    description: "The loop used every round it was allowed.",
  },
  round_failed: {
    label: "Round failed",
    description:
      "A round did not produce a usable score, so the loop stopped there.",
  },
};

export function getStopReasonInfo(stopReason: string | null | undefined): {
  label: string;
  description: string;
} | null {
  if (!stopReason) return null;
  return STOP_REASON_INFO[stopReason] ?? { label: stopReason, description: "" };
}

/** Each round's eval run is created by the backend under this name. */
export function iterationRoundRunName(
  experimentName: string,
  iterationRunId: number,
  roundNumber: number | string,
): string {
  return `${experimentName}-iter${iterationRunId}-r${roundNumber}`;
}

/**
 * Parses the optional "max rounds" input. Empty means "use the backend
 * default"; anything that is not a whole number within the cap is invalid.
 */
export function parseMaxRounds(raw: string): {
  valid: boolean;
  value?: number;
} {
  const trimmed = raw.trim();
  if (!trimmed) return { valid: true };
  if (!/^[1-9]\d*$/.test(trimmed)) return { valid: false };
  const value = parseInt(trimmed, 10);
  if (value > ITERATION_MAX_ROUNDS_CAP) return { valid: false };
  return { valid: true, value };
}

export function isIterationPending(run: TrackedIterationRun): boolean {
  return !run.report || run.report.status === "processing";
}

export function iterationStartError(code: string): string {
  if (code.includes("invalid_callback_url")) {
    return "Frontend callback URL is invalid. Set NEXT_PUBLIC_APP_URL to a public HTTPS host.";
  }
  if (code.includes("webhook_secret")) {
    return "The frontend webhook secret is not configured, so the loop's report could not be received.";
  }
  if (code.includes("evaluation_iteration_enqueue_failed")) {
    return "Backend couldn't queue the iteration loop. Retry in a moment.";
  }
  if (code.includes("config_type_unsupported")) {
    return "Iteration loops only support text-evaluation configs. Pick a text config to continue.";
  }
  if (code.includes("dataset_too_large_for_fast")) {
    return "This dataset is too large for evaluation (limit is 500 items). Pick a smaller dataset.";
  }
  return code || "Failed to start iteration loop";
}

export function loadTrackedIterationRuns(): TrackedIterationRun[] {
  try {
    const parsed: unknown = JSON.parse(
      localStorage.getItem(STORAGE_KEYS.EVAL_ITERATIONS) || "[]",
    );
    if (!Array.isArray(parsed)) return [];
    return (parsed as TrackedIterationRun[]).filter(
      (run) =>
        run &&
        typeof run.iteration_run_id === "number" &&
        isWatchToken(run.watch_token),
    );
  } catch {
    return [];
  }
}

export function saveTrackedIterationRuns(runs: TrackedIterationRun[]): void {
  try {
    localStorage.setItem(
      STORAGE_KEYS.EVAL_ITERATIONS,
      JSON.stringify(runs.slice(0, MAX_TRACKED_RUNS)),
    );
  } catch {
    // storage unavailable or full; the list just won't survive a reload
  }
}
