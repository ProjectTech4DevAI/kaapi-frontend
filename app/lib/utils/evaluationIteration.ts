import type {
  IterationLoopFilter,
  IterationRoundRef,
} from "@/app/lib/types/evaluationIteration";

/** Mirror the backend's EVAL_ITERATION_MAX_ROUNDS_DEFAULT / _HARD_CAP. */
export const ITERATION_DEFAULT_MAX_ROUNDS = 10;
export const ITERATION_MAX_ROUNDS_CAP = 25;
export const ITERATION_NAME_MIN_LENGTH = 3;

const ITERATION_ROUND_NAME_REGEX = /^(.*)-iter(\d+)-r(\d+)$/;

/** Reads the loop and round back out of a per-round eval run name. */
export function parseIterationRoundRunName(
  runName: string | null | undefined,
): IterationRoundRef | null {
  const match = runName?.match(ITERATION_ROUND_NAME_REGEX);
  if (!match) return null;
  return {
    experimentName: match[1],
    iterationRunId: parseInt(match[2], 10),
    roundNumber: parseInt(match[3], 10),
  };
}

export function iterationLoopFilter(
  experimentName: string,
  iterationRunId: number,
): IterationLoopFilter {
  return {
    prefix: iterationRoundRunName(experimentName, iterationRunId, ""),
    label: `${experimentName} · Loop #${iterationRunId}`,
  };
}

/** Each round's eval run is created by the backend under this name. */
function iterationRoundRunName(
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
