import type {
  EvalJob,
  GroupedTraceItem,
  IndividualScore,
  NewScoreObjectV2,
  BasicScoreObject,
  OverallScore,
  ScoreObject,
  TraceItem,
} from "@/app/lib/types/evaluation";

export type VerdictBand = "good" | "needs_refinement" | "needs_improvement";

export const VERDICT_LABELS: Record<VerdictBand, string> = {
  good: "Good",
  needs_refinement: "Needs Refinement",
  needs_improvement: "Needs Improvement",
};

export const VERDICT_DOT_CLASSES: Record<VerdictBand, string> = {
  good: "bg-status-success",
  needs_refinement: "bg-status-warning",
  needs_improvement: "bg-status-error",
};

export const JUDGE_METRICS = {
  GROUND_TRUTH: "Adherence to Ground Truth",
  PROMPT: "Adherence to Prompt",
  KNOWLEDGE_BASE: "Adherence to Knowledge Base",
} as const;

const FIVE_POINT_SCORE_NAMES = new Set<string>(
  Object.values(JUDGE_METRICS).map((name) => name.toLowerCase()),
);

export const isFivePointScore = (name?: string): boolean =>
  !!name && FIVE_POINT_SCORE_NAMES.has(name.toLowerCase());

export const isSameMetric = (a: string, b: string): boolean =>
  a.toLowerCase() === b.toLowerCase();

export function getVerdictBand(
  value: number | string | null | undefined,
  dataType: "NUMERIC" | "CATEGORICAL" | undefined,
  name?: string,
): VerdictBand | null {
  if (dataType === "CATEGORICAL") return null;
  if (name && !isFivePointScore(name)) return null;
  if (value === null || value === undefined) return null;

  const numValue = Number(value);
  if (!Number.isFinite(numValue)) return null;

  if (numValue >= 4) return "good";
  if (numValue >= 2) return "needs_refinement";
  return "needs_improvement";
}

export function hasSummaryScores(
  score: ScoreObject | null | undefined,
): score is NewScoreObjectV2 | BasicScoreObject {
  if (!score) return false;
  return "summary_scores" in score;
}

export function isNewScoreObjectV2(
  score: ScoreObject | null | undefined,
): score is NewScoreObjectV2 {
  if (!score) return false;
  return "summary_scores" in score && "traces" in score;
}

export function getScoreObject(job: EvalJob): ScoreObject | null {
  return job.scores || job.score || null;
}

export function isCosineScoreName(name: string): boolean {
  return /cosine/i.test(name);
}

export function isGroupedFormat(
  traces: TraceItem[] | GroupedTraceItem[],
): traces is GroupedTraceItem[] {
  if (!traces || traces.length === 0) return false;
  return "llm_answers" in traces[0] && Array.isArray(traces[0].llm_answers);
}

export function getOverallScore(
  score: ScoreObject | null | undefined,
): OverallScore | null {
  if (!hasSummaryScores(score)) return null;
  return score.overall ?? null;
}

export function getAiSummary(
  score: ScoreObject | null | undefined,
): string | null {
  const nested = getOverallScore(score)?.ai_summary;
  if (nested) return nested;
  if (!score || !isNewScoreObjectV2(score)) return null;
  return score.ai_summary ?? null;
}

export function normalizeToIndividualScores(
  score: ScoreObject | null | undefined,
): IndividualScore[] {
  if (!score || !isNewScoreObjectV2(score)) return [];

  return score.traces.map((trace: TraceItem | GroupedTraceItem) => {
    if ("llm_answer" in trace) {
      return {
        trace_id: trace.trace_id,
        category: trace.category,
        input: { question: trace.question },
        output: { answer: trace.llm_answer },
        metadata: { ground_truth: trace.ground_truth_answer },
        trace_scores: trace.scores,
        score_trace_url: trace.score_trace_url,
      };
    }
    return { trace_id: "", trace_scores: [] };
  });
}

interface RunFormState {
  experimentName: string;
  selectedDatasetId: string;
  selectedConfigId: string;
  selectedConfigVersion: number;
  isBusy: boolean;
  selectedDataset?: { eligible_for_fast?: boolean | null };
}

export function isRunFormReady({
  experimentName,
  selectedDatasetId,
  selectedConfigId,
  selectedConfigVersion,
  isBusy,
  selectedDataset,
}: RunFormState): boolean {
  return Boolean(
    experimentName.trim() &&
    selectedDatasetId &&
    selectedConfigId &&
    selectedConfigVersion &&
    !isBusy &&
    selectedDataset?.eligible_for_fast !== false,
  );
}

export function formatLatency(ms: number): string {
  return ms >= 1000 ? `${(ms / 1000).toFixed(1)} s` : `${Math.round(ms)} ms`;
}
