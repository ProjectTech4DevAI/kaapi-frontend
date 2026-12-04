"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { apiFetch } from "@/app/lib/apiClient";
import { useToast } from "@/app/hooks/useToast";
import { useVisiblePolling } from "@/app/hooks/useVisiblePolling";
import {
  MAX_WATCH_TOKENS_PER_REQUEST,
  isIterationPending,
  iterationStartError,
  loadTrackedIterationRuns,
  saveTrackedIterationRuns,
} from "@/app/lib/utils/evaluationIteration";
import type {
  EvaluationIterationSnapshotsResponse,
  EvaluationIterationStartResponse,
  StartIterationInput,
  StartIterationResult,
  TrackedIterationRun,
} from "@/app/lib/types/evaluationIteration";

const POLL_INTERVAL_MS = 10000;

interface UseEvaluationIterationsArgs {
  apiKey: string;
  isAuthenticated: boolean;
}

/**
 * Owns the iteration loops started from this browser: starts a loop, keeps
 * the list in localStorage, and polls the BFF for each loop's report until it
 * arrives. The backend has no "list loops" endpoint and only calls back once,
 * when the loop stops, so there is nothing to poll for per-round progress.
 */
export function useEvaluationIterations({
  apiKey,
  isAuthenticated,
}: UseEvaluationIterationsArgs) {
  const toast = useToast();
  const [runs, setRuns] = useState<TrackedIterationRun[]>([]);
  const [isHydrated, setIsHydrated] = useState(false);
  const [isStarting, setIsStarting] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const runsRef = useRef<TrackedIterationRun[]>([]);

  const refresh = useCallback(async () => {
    const pending = runsRef.current
      .filter(isIterationPending)
      .slice(0, MAX_WATCH_TOKENS_PER_REQUEST);
    if (pending.length === 0) return;

    setIsRefreshing(true);
    try {
      const tokens = pending.map((run) => run.watch_token).join(",");
      const res = await fetch(
        `/api/webhooks/evaluation-iteration?tokens=${encodeURIComponent(tokens)}`,
      );
      if (!res.ok) return;
      const body = (await res.json()) as EvaluationIterationSnapshotsResponse;
      const found = body.data ?? {};
      const settled = pending.filter((run) => found[run.watch_token]);
      if (settled.length === 0) return;

      setRuns((prev) =>
        prev.map((run) =>
          found[run.watch_token]
            ? { ...run, report: found[run.watch_token] }
            : run,
        ),
      );
      for (const run of settled) {
        const report = found[run.watch_token];
        if (report.status === "completed") {
          toast.success(`Iteration loop "${run.experiment_name}" finished`);
        } else if (report.status === "failed") {
          toast.error(`Iteration loop "${run.experiment_name}" failed`);
        }
      }
    } catch (e) {
      console.error("iteration report poll error:", e);
    } finally {
      setIsRefreshing(false);
    }
  }, [toast]);

  useEffect(() => {
    const stored = loadTrackedIterationRuns();
    runsRef.current = stored;
    setRuns(stored);
    setIsHydrated(true);
    void refresh();
    // run once on mount
  }, []);

  useEffect(() => {
    runsRef.current = runs;
    if (isHydrated) saveTrackedIterationRuns(runs);
  }, [runs, isHydrated]);

  const hasPending = runs.some(isIterationPending);
  useVisiblePolling(refresh, POLL_INTERVAL_MS, {
    enabled: isHydrated && hasPending,
  });

  const startIteration = useCallback(
    async (input: StartIterationInput): Promise<StartIterationResult> => {
      if (!isAuthenticated) {
        return { ok: false, error: "Please log in to run iteration loops." };
      }
      setIsStarting(true);
      try {
        const { dataset_name, ...payload } = input;
        const body = await apiFetch<EvaluationIterationStartResponse>(
          "/api/evaluations/iterations",
          apiKey,
          { method: "POST", body: JSON.stringify(payload) },
        );
        const started = body.data;
        if (!body.success || !started?.watch_token) {
          return { ok: false, error: iterationStartError(body.error || "") };
        }
        const tracked: TrackedIterationRun = {
          iteration_run_id: started.iteration_run_id,
          watch_token: started.watch_token,
          experiment_name: payload.experiment_name,
          dataset_id: payload.dataset_id,
          dataset_name,
          config_id: payload.config_id,
          config_version: payload.config_version,
          max_rounds: payload.max_rounds ?? null,
          started_at: started.inserted_at || new Date().toISOString(),
          report: null,
        };
        setRuns((prev) => [tracked, ...prev]);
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

  const removeRun = useCallback((watchToken: string) => {
    setRuns((prev) => prev.filter((run) => run.watch_token !== watchToken));
  }, []);

  return {
    runs,
    isHydrated,
    isStarting,
    isRefreshing,
    hasPending,
    startIteration,
    refresh,
    removeRun,
  };
}
