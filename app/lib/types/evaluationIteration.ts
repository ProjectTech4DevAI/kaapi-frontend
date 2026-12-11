/** Mirrors the backend's `app/models/evaluation_iteration.py` public shapes. */

export type EvaluationIterationStatus = "processing" | "completed" | "failed";

export type EvaluationIterationStopReason =
  | "ceiling_reached"
  | "max_rounds_reached"
  | "round_failed";

export interface EvaluationIterationCreatePayload {
  dataset_id: number;
  experiment_name: string;
  config_id: string;
  config_version: number;
  max_rounds?: number;
}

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
  stop_score: number;
  kb_score: number | null;
}

export interface EvaluationIterationReportPublic {
  iteration_run_id: number;
  status: EvaluationIterationStatus;
  stop_reason: EvaluationIterationStopReason | string | null;
  best_round: EvaluationIterationRoundPublic | null;
  history: EvaluationIterationRoundPublic[];
  error_message: string | null;
}

export interface EvaluationIterationStartResponse {
  success: boolean;
  error?: string | null;
  data?: EvaluationIterationRunImmediatePublic | null;
}

export interface StartIterationResult {
  ok: boolean;
  error?: string;
}

export interface IterationLoopFilter {
  prefix: string;
  label: string;
}

export interface IterationRoundRef {
  experimentName: string;
  iterationRunId: number;
  roundNumber: number;
}
