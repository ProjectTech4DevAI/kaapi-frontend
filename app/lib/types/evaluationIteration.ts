/** Mirrors the backend's `app/models/evaluation_iteration.py` public shapes. */

export type EvaluationIterationStatus = "processing" | "completed" | "failed";

export type EvaluationIterationStopReason =
  | "ceiling_reached"
  | "max_rounds_reached"
  | "round_failed";

/** Body the browser sends to the BFF; the BFF adds `callback_url`. */
export interface EvaluationIterationCreatePayload {
  dataset_id: number;
  experiment_name: string;
  config_id: string;
  config_version: number;
  max_rounds?: number;
}

/** 202 body of `POST /api/v2/evaluations/iterations`. */
export interface EvaluationIterationRunImmediatePublic {
  iteration_run_id: number;
  status: EvaluationIterationStatus;
  message: string;
  inserted_at: string;
  updated_at: string;
}

export interface EvaluationIterationRoundPublic {
  round_number: number;
  eval_run_id: number;
  config_version: number;
  /** Mean of Adherence to Ground Truth and Adherence to Prompt. */
  stop_score: number;
  /** Adherence to Knowledge Base. Recorded for visibility, never gates. */
  kb_score: number | null;
}

/** Callback payload delivered once the loop reaches a terminal state. */
export interface EvaluationIterationReportPublic {
  iteration_run_id: number;
  status: EvaluationIterationStatus;
  stop_reason: EvaluationIterationStopReason | string | null;
  best_round: EvaluationIterationRoundPublic | null;
  history: EvaluationIterationRoundPublic[];
  error_message: string | null;
}

export interface EvaluationIterationSnapshot extends EvaluationIterationReportPublic {
  updated_at: string;
}

/**
 * The BFF adds `watch_token`: an unguessable handle the browser uses to read
 * the report back. `iteration_run_id` is a sequential integer, so it must not
 * be the lookup key for an endpoint that has no caller authentication.
 */
export interface EvaluationIterationStartData extends EvaluationIterationRunImmediatePublic {
  watch_token: string;
}

export interface EvaluationIterationStartResponse {
  success: boolean;
  error?: string | null;
  data?: EvaluationIterationStartData | null;
}

export interface EvaluationIterationSnapshotsResponse {
  success: boolean;
  data?: Record<string, EvaluationIterationSnapshot>;
}

/** A loop this browser started, persisted in localStorage. */
export interface TrackedIterationRun {
  iteration_run_id: number;
  watch_token: string;
  experiment_name: string;
  dataset_id: number;
  dataset_name: string | null;
  config_id: string;
  config_version: number;
  max_rounds: number | null;
  started_at: string;
  report: EvaluationIterationSnapshot | null;
}

export interface StartIterationInput extends EvaluationIterationCreatePayload {
  dataset_name: string | null;
}

export interface StartIterationResult {
  ok: boolean;
  error?: string;
}

export interface EvaluationIterationStoreShape {
  reports: Map<string, EvaluationIterationSnapshot>;
}
