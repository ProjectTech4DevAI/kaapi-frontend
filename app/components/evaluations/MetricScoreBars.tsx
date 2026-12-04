"use client";

import type {
  ScoreBreakdownItem,
  SummaryScore,
} from "@/app/lib/types/evaluation";
import { getVerdictBand, VerdictBand } from "@/app/lib/utils/evaluation";
import { InfoTooltip } from "@/app/components/ui";

interface MetricScoreBarsProps {
  /** Judge metrics on the 0-5 scale. */
  scores: SummaryScore[];
  /** Per-metric weights from the overall rollup, when the run has one. */
  breakdown?: ScoreBreakdownItem[];
  totalItems?: number;
  /** Metrics the run was expected to report but did not; shown as "No result". */
  missingNames?: string[];
}

const MAX_SCORE = 5;
const SEGMENTS = Array.from({ length: MAX_SCORE }, (_, i) => i);

const BAND_TONES: Record<VerdictBand, { fill: string; text: string }> = {
  good: { fill: "bg-status-success", text: "text-status-success" },
  needs_refinement: {
    fill: "bg-status-warning",
    text: "text-status-warning",
  },
  needs_improvement: { fill: "bg-status-error", text: "text-status-error" },
};

const LEGEND: { band: VerdictBand; label: string }[] = [
  { band: "needs_improvement", label: "Below 2 needs improvement" },
  { band: "needs_refinement", label: "2 to 4 needs refinement" },
  { band: "good", label: "4 to 5 good" },
];

function findWeight(
  breakdown: ScoreBreakdownItem[] | undefined,
  name: string,
): number | null {
  const match = breakdown?.find(
    (item) => item.name.toLowerCase() === name.toLowerCase(),
  );
  return match ? match.weight : null;
}

function pairsLabel(score: SummaryScore, totalItems?: number): string {
  const pairs =
    totalItems && score.total_pairs < totalItems
      ? `${score.total_pairs}/${totalItems}`
      : `${score.total_pairs}`;
  const spread =
    score.std !== undefined ? ` (± ${score.std.toFixed(2)} std dev)` : "";
  return `Average across ${pairs} scored pairs${spread}.`;
}

/** One row per judge metric: name, weight, score out of 5 and a 5-part bar. */
export default function MetricScoreBars({
  scores,
  breakdown,
  totalItems,
  missingNames = [],
}: MetricScoreBarsProps) {
  return (
    <div className="rounded-lg bg-bg-primary shadow-sm px-5 py-4 space-y-4">
      {scores.map((score) => {
        const avg = score.avg ?? 0;
        const band =
          getVerdictBand(score.avg, score.data_type, score.name) ??
          "needs_improvement";
        const tone = BAND_TONES[band];
        const weight = findWeight(breakdown, score.name);

        return (
          <div key={score.name}>
            <div className="flex items-center justify-between gap-3 mb-1.5">
              <div className="flex items-center gap-1.5 min-w-0 text-sm">
                <span className="font-semibold text-text-primary truncate">
                  {score.name}
                </span>
                {weight !== null && (
                  <span className="text-text-secondary shrink-0">
                    · weight {Math.round(weight * 100)}%
                  </span>
                )}
                <InfoTooltip text={pairsLabel(score, totalItems)} />
              </div>
              <div className="shrink-0 tabular-nums">
                <span className={`text-sm font-bold ${tone.text}`}>
                  {score.avg !== undefined ? score.avg.toFixed(2) : "N/A"}
                </span>
                <span className="text-xs text-text-secondary">
                  /{MAX_SCORE}
                </span>
              </div>
            </div>
            <div
              className="flex gap-1"
              role="img"
              aria-label={`${score.name}: ${avg.toFixed(2)} out of ${MAX_SCORE}`}
            >
              {SEGMENTS.map((index) => {
                const filled = Math.min(Math.max(avg - index, 0), 1);
                return (
                  <div
                    key={index}
                    className="h-2 flex-1 rounded-full bg-neutral-200/70 overflow-hidden"
                  >
                    <div
                      className={`h-full rounded-full ${tone.fill}`}
                      style={{ width: `${filled * 100}%` }}
                    />
                  </div>
                );
              })}
            </div>
          </div>
        );
      })}

      {missingNames.map((name) => {
        const weight = findWeight(breakdown, name);
        return (
          <div key={name} className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-1.5 min-w-0 text-sm">
              <span className="font-semibold text-text-primary truncate">
                {name}
              </span>
              {weight !== null && (
                <span className="text-text-secondary shrink-0">
                  · weight {Math.round(weight * 100)}%
                </span>
              )}
            </div>
            <span className="shrink-0 text-xs italic text-text-secondary">
              No result for this run
            </span>
          </div>
        );
      })}

      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 pt-1 text-xs text-text-secondary">
        {LEGEND.map((entry) => (
          <span key={entry.band} className="inline-flex items-center gap-1.5">
            <span
              className={`w-2 h-2 rounded-full ${BAND_TONES[entry.band].fill}`}
            />
            {entry.label}
          </span>
        ))}
      </div>
    </div>
  );
}
