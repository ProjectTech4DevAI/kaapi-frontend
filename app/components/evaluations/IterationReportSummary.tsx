"use client";

import { getStopReasonInfo } from "@/app/lib/utils/evaluationIteration";
import type { EvaluationIterationSnapshot } from "@/app/lib/types/evaluationIteration";
import IterationRoundsTable from "./IterationRoundsTable";

interface IterationReportSummaryProps {
  report: EvaluationIterationSnapshot;
  configId: string;
}

/** The terminal report of a loop: why it stopped, the best round, history. */
export default function IterationReportSummary({
  report,
  configId,
}: IterationReportSummaryProps) {
  const stopReason = getStopReasonInfo(report.stop_reason);
  const bestRound = report.best_round ?? null;

  return (
    <>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="rounded-lg px-4 py-3 bg-bg-secondary">
          <div className="text-xs font-medium text-text-secondary">
            Why it stopped
          </div>
          <div className="text-sm font-semibold text-text-primary mt-1">
            {stopReason?.label ?? "Not reported"}
          </div>
          {stopReason?.description && (
            <p className="text-xs mt-1 text-text-secondary">
              {stopReason.description}
            </p>
          )}
        </div>
        <div className="rounded-lg px-4 py-3 bg-bg-secondary">
          <div className="text-xs font-medium text-text-secondary">
            Best round
          </div>
          {bestRound ? (
            <>
              <div className="text-sm font-semibold text-text-primary mt-1">
                Round {bestRound.round_number} · config v
                {bestRound.config_version}
              </div>
              <p className="text-xs mt-1 text-text-secondary tabular-nums">
                Stop score {bestRound.stop_score.toFixed(2)} of 5 across{" "}
                {report.history.length}{" "}
                {report.history.length === 1 ? "round" : "rounds"}
              </p>
            </>
          ) : (
            <div className="text-sm font-semibold text-text-primary mt-1">
              No scored round
            </div>
          )}
        </div>
      </div>

      {report.error_message && (
        <div className="rounded-lg px-3 py-2 bg-status-error-bg border border-status-error-border">
          <p className="text-xs wrap-break-word text-status-error-text">
            {report.error_message}
          </p>
        </div>
      )}

      <IterationRoundsTable
        history={report.history}
        bestRoundNumber={bestRound?.round_number ?? null}
        configId={configId}
      />
    </>
  );
}
