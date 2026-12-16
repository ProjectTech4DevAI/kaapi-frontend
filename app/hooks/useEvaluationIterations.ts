"use client";

import { useCallback, useState } from "react";
import { apiFetch } from "@/app/lib/apiClient";
import { iterationStartError } from "@/app/lib/utils/evaluationIteration";
import type {
  EvaluationIterationCreatePayload,
  EvaluationIterationStartResponse,
  StartIterationResult,
} from "@/app/lib/types/evaluationIteration";

interface UseEvaluationIterationsArgs {
  apiKey: string;
  isAuthenticated: boolean;
}

/**
 * Starts an iteration loop. Each round the loop runs is an ordinary
 * evaluation run, so progress is followed in the Evaluations tab.
 */
export function useEvaluationIterations({
  apiKey,
  isAuthenticated,
}: UseEvaluationIterationsArgs) {
  const [isStarting, setIsStarting] = useState(false);

  const startIteration = useCallback(
    async (
      payload: EvaluationIterationCreatePayload,
    ): Promise<StartIterationResult> => {
      if (!isAuthenticated) {
        return { ok: false, error: "Please log in to run iteration loops." };
      }
      setIsStarting(true);
      try {
        const body = await apiFetch<EvaluationIterationStartResponse>(
          "/api/evaluations/iterations",
          apiKey,
          { method: "POST", body: JSON.stringify(payload) },
        );
        if (!body.success || body.data?.iteration_run_id === undefined) {
          return { ok: false, error: iterationStartError(body.error || "") };
        }
        return { ok: true };
      } catch (err: unknown) {
        const code = err instanceof Error ? err.message : String(err);
        return { ok: false, error: iterationStartError(code) };
      } finally {
        setIsStarting(false);
      }
    },
    [apiKey, isAuthenticated],
  );

  return { isStarting, startIteration };
}
