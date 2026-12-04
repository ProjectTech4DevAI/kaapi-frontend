"use client";

import Link from "next/link";
import { InfoTooltip } from "@/app/components/ui";
import VerdictBadge from "./VerdictBadge";
import type { EvaluationIterationRoundPublic } from "@/app/lib/types/evaluationIteration";

interface IterationRoundsTableProps {
  history: EvaluationIterationRoundPublic[];
  bestRoundNumber: number | null;
  configId: string;
}

function formatScore(value: number | null | undefined): string {
  return typeof value === "number" && Number.isFinite(value)
    ? value.toFixed(2)
    : "—";
}

function ScoreDelta({ delta }: { delta: number | null }) {
  if (delta === null) return <span className="text-text-secondary">—</span>;
  const rounded = Number(delta.toFixed(2));
  if (rounded === 0) return <span className="text-text-secondary">0.00</span>;
  return (
    <span
      className={
        rounded > 0 ? "text-status-success-text" : "text-status-error-text"
      }
    >
      {rounded > 0 ? "+" : "−"}
      {Math.abs(rounded).toFixed(2)}
    </span>
  );
}

export default function IterationRoundsTable({
  history,
  bestRoundNumber,
  configId,
}: IterationRoundsTableProps) {
  if (history.length === 0) {
    return (
      <p className="text-xs text-text-secondary">
        No round produced a score before the loop stopped.
      </p>
    );
  }

  const headClass =
    "px-3 py-2 text-left text-[11px] font-semibold uppercase tracking-wide text-text-secondary whitespace-nowrap";
  const cellClass = "px-3 py-2 text-sm text-text-primary whitespace-nowrap";

  return (
    <div className="overflow-x-auto rounded-lg border border-border">
      <table className="w-full border-collapse">
        <thead className="bg-bg-secondary">
          <tr>
            <th className={headClass}>Round</th>
            <th className={headClass}>Config version</th>
            <th className={headClass}>
              <span className="inline-flex items-center gap-1">
                Stop score
                <InfoTooltip text="Mean of Adherence to Ground Truth and Adherence to Prompt (0-5). This is the score that decides when the loop stops and which round is best." />
              </span>
            </th>
            <th className={headClass}>Change</th>
            <th className={headClass}>
              <span className="inline-flex items-center gap-1">
                Knowledge Base
                <InfoTooltip text="Adherence to Knowledge Base (0-5). Shown for reference only: it is not part of the stop score and never stops the loop." />
              </span>
            </th>
            <th className={headClass} />
          </tr>
        </thead>
        <tbody>
          {history.map((round, index) => {
            const isBest = round.round_number === bestRoundNumber;
            const previous = index > 0 ? history[index - 1] : null;
            const delta = previous
              ? round.stop_score - previous.stop_score
              : null;
            return (
              <tr
                key={round.round_number}
                className={`border-t border-border ${isBest ? "bg-status-success-bg/40" : ""}`}
              >
                <td className={cellClass}>
                  <span className="inline-flex items-center gap-2">
                    {round.round_number}
                    {isBest && (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase tracking-wide bg-status-success-bg text-status-success-text">
                        Best
                      </span>
                    )}
                  </span>
                </td>
                <td className={cellClass}>
                  <Link
                    href={`/configurations/prompt-editor?config=${encodeURIComponent(
                      configId,
                    )}&version=${round.config_version}&from=evaluations`}
                    className="underline text-accent-primary"
                  >
                    v{round.config_version}
                  </Link>
                </td>
                <td className={`${cellClass} tabular-nums`}>
                  <span className="inline-flex items-center gap-2">
                    <span className="font-semibold">
                      {formatScore(round.stop_score)}
                    </span>
                    <VerdictBadge value={round.stop_score} dataType="NUMERIC" />
                  </span>
                </td>
                <td className={`${cellClass} tabular-nums`}>
                  <ScoreDelta delta={delta} />
                </td>
                <td className={`${cellClass} tabular-nums text-text-secondary`}>
                  {formatScore(round.kb_score)}
                </td>
                <td className={`${cellClass} text-right`}>
                  <Link
                    href={`/evaluations/${round.eval_run_id}`}
                    className="text-xs underline text-accent-primary"
                  >
                    View results
                  </Link>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
