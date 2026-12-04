export type Tab = "datasets" | "evaluations";

/** Tabs of the text evaluation page, which adds the iteration loop view. */
export type TextEvalTab = Tab | "iterations";

export interface TraceScore {
  name: string;
  value: number | string;
  data_type: "NUMERIC" | "CATEGORICAL";
  comment?: string;
  /** Judge model's explanation for the score (v2 judge metrics, e.g. Adherence to Ground Truth/Prompt/Knowledge Base, 0-5 scale). */
  reasoning?: string;
}

export interface TraceItem {
  trace_id: string;
  question: string;
  llm_answer: string;
  ground_truth_answer: string;
  question_id?: number;
  category?: string;
  scores: TraceScore[];
  score_trace_url?: string;
}

export interface GroupedTraceItem {
  question_id: number;
  question: string;
  ground_truth_answer: string;
  llm_answers: string[];
  trace_ids: string[];
  category?: string;
  scores: TraceScore[][];
}

export interface IndividualScore {
  trace_id: string;
  category?: string;
  input?: {
    question: string;
  };
  output?: {
    answer: string;
  };
  metadata?: {
    ground_truth?: string;
    item_id?: string;
    response_id?: string;
  };
  trace_scores: TraceScore[];
  score_trace_url?: string;
}

export interface CategoryMetric {
  category: string;
  total_evals: number;
  avg_cosine: number | null;
  avg_correctness: number | null;
}

export interface SummaryScore {
  name: string;
  avg?: number;
  std?: number;
  total_pairs: number;
  data_type: "NUMERIC" | "CATEGORICAL";
  distribution?: Record<string, number>; // For categorical data
}

export interface ScoreBreakdownItem {
  name: string;
  score: number;
  weight: number;
  delta?: number | null;
  verdict: string;
}

export interface OverallScore {
  overall_score: number;
  verdict: string;
  breakdown: ScoreBreakdownItem[];
  /** LLM-written run summary; null when the backend could not generate one. */
  ai_summary?: string | null;
}

export interface NewScoreObjectV2 {
  summary_scores: SummaryScore[];
  traces: TraceItem[] | GroupedTraceItem[];
  category_metrics?: CategoryMetric[];
  overall?: OverallScore | null;
  ai_summary?: string | null;
}

export interface PerItemScore {
  trace_id: string;
  cosine_similarity: number;
}

export interface CosineSimilarity {
  avg: number;
  std: number;
  total_pairs: number;
  per_item_scores: PerItemScore[];
}

export interface LegacyScoreObject {
  cosine_similarity: CosineSimilarity;
}

export interface BasicScoreObject {
  summary_scores: SummaryScore[];
  /** The list endpoint returns the summary without traces but keeps the rollup. */
  overall?: OverallScore | null;
}

export type ScoreObject =
  | NewScoreObjectV2
  | BasicScoreObject
  | LegacyScoreObject;

export interface AssistantConfig {
  name: string;
  model: string;
  knowledge_base_ids: string[];
  project_id: number;
  organization_id: number;
  updated_at: string;
  deleted_at: string | null;
  instructions: string;
  assistant_id: string;
  temperature: number;
  max_num_results: number;
  id: number;
  inserted_at: string;
  is_deleted: boolean;
}

export interface EvalCostEntry {
  model: string;
  cost_usd: number;
  input_tokens?: number;
  output_tokens?: number;
  prompt_tokens?: number;
  total_tokens: number;
}

export interface EvalCost {
  response?: EvalCostEntry;
  judge?: EvalCostEntry;
  embedding?: EvalCostEntry;
  total_cost_usd: number;
}

/** Average model-call latency for one stage of a fast run. */
export interface EvalLatencyEntry {
  avg_latency_ms: number;
}

export interface EvalLatency {
  response?: EvalLatencyEntry | null;
  embedding?: EvalLatencyEntry | null;
  judge?: EvalLatencyEntry | null;
}

export type RunMode = "batch" | "fast";

export interface EvalJob {
  id: number;
  run_name: string;
  run_mode?: RunMode;
  is_judge_run?: boolean;
  dataset_name: string;
  dataset_id: number;
  batch_job_id: number;
  embedding_batch_job_id: number | null;
  status: string;
  object_store_url: string | null;
  total_items: number;
  score?: ScoreObject | null;
  scores?: ScoreObject | null; // Alternative field name
  error_message: string | null;
  config?: {
    model?: string;
    instructions?: string;
    tools?: unknown[];
    include?: string[];
    temperature?: number;
  };
  config_id?: string;
  config_version?: number;
  model?: string;
  assistant_id?: string;
  organization_id: number;
  project_id: number;
  cost?: EvalCost | null;
  /** Fast runs only; null for batch runs. */
  latency?: EvalLatency | null;
  inserted_at: string;
  updated_at: string;
}

export interface EvalJobApiResponse {
  success?: boolean;
  error?: string;
  data?: EvalJob;
}
