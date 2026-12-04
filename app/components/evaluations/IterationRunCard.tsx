"use client";

import { getStatusColor } from "@/app/components/utils";
import { timeAgo } from "@/app/lib/utils";
import { Button } from "@/app/components/ui";
import { DatabaseIcon } from "@/app/components/icons/evaluations";
import {
  ITERATION_DEFAULT_MAX_ROUNDS,
  iterationRoundRunName,
} from "@/app/lib/utils/evaluationIteration";
import type { TrackedIterationRun } from "@/app/lib/types/evaluationIteration";
import IterationReportSummary from "./IterationReportSummary";

interface IterationRunCardProps {
  run: TrackedIterationRun;
  onRemove: (watchToken: string) => void;
}

export default function IterationRunCard({
  run,
  onRemove,
}: IterationRunCardProps) {
  const report = run.report;
  const status = report?.status ?? "processing";
  const isProcessing = status === "processing";
  const statusColor = getStatusColor(status);
  const maxRounds = run.max_rounds ?? ITERATION_DEFAULT_MAX_ROUNDS;

  return (
    <div
      className={`rounded-lg overflow-hidden bg-bg-primary shadow-sm border-l-3 ${statusColor.border}`}
    >
      <div className="px-5 py-4 space-y-3">
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 min-w-0">
              <span className="text-sm font-semibold truncate text-text-primary">
                {run.experiment_name}
              </span>
              <span className="text-xs text-text-secondary shrink-0">
                Loop #{run.iteration_run_id}
              </span>
            </div>
            <div className="text-xs mt-0.5 text-text-secondary">
              Started {timeAgo(run.started_at)}
            </div>
          </div>
          <span
            className={`px-2.5 py-1 rounded-full text-xs font-semibold uppercase tracking-wide shrink-0 ${statusColor.bg} ${statusColor.text}`}
          >
            {status}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-text-secondary">
          {run.dataset_name && (
            <span className="flex items-center gap-1.5 min-w-0">
              <DatabaseIcon className="shrink-0" />
              <span className="block truncate">{run.dataset_name}</span>
            </span>
          )}
          <span>Started from v{run.config_version}</span>
          <span>Up to {maxRounds} rounds</span>
        </div>

        {isProcessing && (
          <div className="rounded-lg px-3 py-2 bg-bg-secondary text-xs text-text-secondary space-y-1">
            <p>
              The loop is running in the background. The round-by-round report
              appears here when it stops.
            </p>
            <p>
              Meanwhile, each round shows up in the Evaluations tab as{" "}
              <span className="font-mono text-text-primary wrap-anywhere">
                {iterationRoundRunName(
                  run.experiment_name,
                  run.iteration_run_id,
                  "N",
                )}
              </span>
              .
            </p>
          </div>
        )}

        {report && !isProcessing && (
          <IterationReportSummary report={report} configId={run.config_id} />
        )}

        <div className="flex justify-end">
          <Button
            variant="outline"
            size="sm"
            onClick={() => onRemove(run.watch_token)}
          >
            Remove from list
          </Button>
        </div>
      </div>
    </div>
  );
}
