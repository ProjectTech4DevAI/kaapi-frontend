/**
 * Server-side in-memory store for evaluation iteration reports. The backend
 * POSTs one report per loop to `/api/webhooks/evaluation-iteration` once the
 * loop stops; this store keeps it so the browser can read it back through the
 * BFF. Same shape as the prompt-improvement store, with two differences:
 * entries are keyed by the per-loop watch token (not the sequential
 * `iteration_run_id`), and they live longer because a loop can run for hours.
 */

import type {
  EvaluationIterationReportPublic,
  EvaluationIterationSnapshot,
  EvaluationIterationStoreShape,
} from "@/app/lib/types/evaluationIteration";

const globalKey = Symbol.for("kaapi.evaluationIterationStore");

type WithStore = { [globalKey]?: EvaluationIterationStoreShape };
const g = globalThis as unknown as WithStore;

if (!g[globalKey]) {
  g[globalKey] = { reports: new Map() };
}

const store = g[globalKey]!;

const MAX_REPORTS = 500;
const TTL_MS = 7 * 24 * 60 * 60 * 1000;

function prune(): void {
  const now = Date.now();
  for (const [token, snap] of store.reports.entries()) {
    if (now - new Date(snap.updated_at).getTime() > TTL_MS) {
      store.reports.delete(token);
    }
  }
  if (store.reports.size > MAX_REPORTS) {
    let excess = store.reports.size - MAX_REPORTS;
    for (const token of store.reports.keys()) {
      if (excess <= 0) break;
      store.reports.delete(token);
      excess -= 1;
    }
  }
}

export function saveIterationReport(
  watchToken: string,
  report: EvaluationIterationReportPublic,
): void {
  store.reports.set(watchToken, {
    iteration_run_id: report.iteration_run_id,
    status: report.status,
    stop_reason: report.stop_reason ?? null,
    best_round: report.best_round ?? null,
    history: Array.isArray(report.history) ? report.history : [],
    error_message: report.error_message ?? null,
    updated_at: new Date().toISOString(),
  });
  prune();
}

export function getIterationReport(
  watchToken: string,
): EvaluationIterationSnapshot | null {
  return store.reports.get(watchToken) ?? null;
}
