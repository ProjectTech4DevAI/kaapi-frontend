"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { EvalJob, AssistantConfig } from "@/app/lib/types/evaluation";
import { getOverallScore, getScoreObject } from "@/app/lib/utils/evaluation";
import { getStatusColor } from "@/app/components/utils";
import { timeAgo, formatCostUSD } from "@/app/lib/utils";
import {
  iterationLoopFilter,
  parseIterationRoundRunName,
} from "@/app/lib/utils/evaluationIteration";
import type { IterationLoopFilter } from "@/app/lib/types/evaluationIteration";
import { Button, ConfigModal, InfoTooltip } from "@/app/components/ui";
import {
  RunModeBadge,
  ScoreDisplay,
  VerdictBadge,
} from "@/app/components/evaluations";
import { CostIcon, DatabaseIcon } from "@/app/components/icons/evaluations";

export interface EvalRunCardProps {
  job: EvalJob;
  assistantConfig?: AssistantConfig;
  onLoopSelect?: (filter: IterationLoopFilter) => void;
}

export default function EvalRunCard({
  job,
  assistantConfig,
  onLoopSelect,
}: EvalRunCardProps) {
  const router = useRouter();
  const [isConfigModalOpen, setIsConfigModalOpen] = useState(false);

  const isCompleted = job.status?.toLowerCase() === "completed";
  const scoreObj = getScoreObject(job);
  const overall = isCompleted ? getOverallScore(scoreObj) : null;
  const statusColor = getStatusColor(job.status || "");
  const isJudgeRun = job.is_judge_run;
  const loopRound = parseIterationRoundRunName(job.run_name);

  return (
    <div
      className={`rounded-lg overflow-hidden bg-bg-primary shadow-sm border-l-3 ${statusColor.border}`}
    >
      <div className="px-5 py-4">
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 min-w-0">
              <span className="text-sm font-semibold truncate text-text-primary">
                {job.run_name}
              </span>
              <RunModeBadge runMode={job.run_mode} />
              {loopRound && (
                <button
                  type="button"
                  onClick={() =>
                    onLoopSelect?.(
                      iterationLoopFilter(
                        loopRound.experimentName,
                        loopRound.iterationRunId,
                      ),
                    )
                  }
                  disabled={!onLoopSelect}
                  className="inline-flex items-center shrink-0 px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase tracking-wide bg-accent-primary/10 text-accent-primary enabled:cursor-pointer enabled:hover:bg-accent-primary/20 transition-colors"
                  title="Round of an iteration loop. Click to show only this loop's rounds."
                >
                  Loop #{loopRound.iterationRunId} · Round{" "}
                  {loopRound.roundNumber}
                </button>
              )}
            </div>
            {job.inserted_at && (
              <div className="text-xs mt-0.5 text-text-secondary">
                {timeAgo(job.inserted_at)}
              </div>
            )}
            {job.error_message && (
              <div className="mt-2 text-xs wrap-break-word overflow-hidden text-status-error-text">
                {job.error_message}
              </div>
            )}
          </div>
          <div className="flex flex-wrap items-center justify-end gap-2 shrink-0">
            {overall && (
              <VerdictBadge
                value={overall.overall_score}
                dataType="NUMERIC"
                size="md"
                valueLabel="Overall"
              />
            )}
            <span
              className={`px-2.5 py-1 rounded-full text-xs font-semibold uppercase tracking-wide ${statusColor.bg} ${statusColor.text}`}
            >
              {job.status}
            </span>
          </div>
        </div>

        {scoreObj && (
          <div className="mt-3">
            <ScoreDisplay
              score={scoreObj}
              errorMessage={job.error_message}
              isJudgeRun={isJudgeRun}
            />
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 mt-3">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-text-secondary min-w-0">
            {job.dataset_name && (
              <span className="flex items-center gap-1.5 min-w-0">
                <DatabaseIcon className="shrink-0" />
                <span className="block truncate">{job.dataset_name}</span>
              </span>
            )}
            {job.assistant_id && assistantConfig?.name && (
              <span className="inline-block px-1.5 py-0.5 rounded bg-bg-secondary truncate max-w-40">
                {assistantConfig.name}
              </span>
            )}
            {job.cost?.total_cost_usd != null && (
              <span className="flex items-center gap-1.5">
                <CostIcon className="shrink-0" />
                {formatCostUSD(job.cost.total_cost_usd)}
                <InfoTooltip
                  text={
                    <div className="grid grid-cols-[1fr_auto] gap-x-3 gap-y-1 tabular-nums">
                      {job.cost.response && (
                        <>
                          <span>Response generation</span>
                          <span className="text-left">
                            {formatCostUSD(job.cost.response.cost_usd)}
                          </span>
                        </>
                      )}
                      {job.cost.judge && (
                        <>
                          <span>Judge scoring</span>
                          <span className="text-left">
                            {formatCostUSD(job.cost.judge.cost_usd)}
                          </span>
                        </>
                      )}
                      {job.cost.embedding && !isJudgeRun && (
                        <>
                          <span>Cosine similarity calculation</span>
                          <span className="text-left">
                            {formatCostUSD(job.cost.embedding.cost_usd)}
                          </span>
                        </>
                      )}
                    </div>
                  }
                />
              </span>
            )}
          </div>
          <div className="flex items-center gap-2 shrink-0 ml-auto">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setIsConfigModalOpen(true)}
            >
              View Config
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => router.push(`/evaluations/${job.id}`)}
              disabled={!isCompleted}
            >
              View Results
            </Button>
          </div>
        </div>
      </div>

      <ConfigModal
        isOpen={isConfigModalOpen}
        onClose={() => setIsConfigModalOpen(false)}
        job={job}
        assistantConfig={assistantConfig}
      />
    </div>
  );
}
