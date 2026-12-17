"use client";

import { formatRelativeTime } from "@/app/lib/utils";
import ChildRunStageProgress from "@/app/components/assessment/ChildRunStageProgress";
import { STATUS_BADGE_CLASSES } from "@/app/lib/assessment/constants";
import { formatStatusLabel, getResultTone } from "@/app/lib/assessment/results";
import RunRowActions from "./RunRowActions";
import RunRowMeta from "./RunRowMeta";
import type { RunRowProps } from "@/app/lib/types/assessment";

export default function RunRow({ row, onRetried }: RunRowProps) {
  const { assessment, stages, isActive } = row;
  const tone = getResultTone(assessment.status);

  return (
    <article className="shrink-0 rounded-xl border border-border bg-bg-primary px-4 py-3">
      <div className="flex items-center justify-between gap-2">
        <h3
          title={assessment.experiment_name ?? undefined}
          className="min-w-0 truncate text-sm font-semibold leading-6 text-text-primary"
        >
          {assessment.experiment_name?.trim() || "Untitled run"}
        </h3>
        <span
          className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-medium first-letter:uppercase ${STATUS_BADGE_CLASSES[tone]}`}
        >
          {formatStatusLabel(assessment.status)}
        </span>
      </div>

      <RunRowMeta row={row} />

      {assessment.error && (
        <details className="mt-2 text-xs text-status-error-text">
          <summary className="w-fit cursor-pointer font-medium">
            View error details
          </summary>
          <p className="mt-2 rounded-lg bg-status-error-bg p-3 whitespace-pre-wrap [overflow-wrap:anywhere]">
            {assessment.error}
          </p>
        </details>
      )}

      {isActive && stages.length > 0 && (
        <div className="mt-2.5">
          <ChildRunStageProgress stages={stages} />
        </div>
      )}

      <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
        <time
          className="text-xs text-text-secondary"
          dateTime={assessment.inserted_at}
        >
          Started {formatRelativeTime(assessment.inserted_at)}
        </time>
        <RunRowActions row={row} onRetried={onRetried} />
      </div>
    </article>
  );
}
