"use client";

import { ChevronRightIcon, RefreshIcon } from "@/app/components/icons";
import { useAssessmentData } from "@/app/hooks";
import { useRetryRun } from "@/app/hooks/useRetryRun";
import { isRetryableStatus } from "@/app/lib/assessment/results";
import { loadSubmissionInputs } from "@/app/lib/assessment/submissionInputs";
import type {
  HomeRunRow,
  RunRowActionsProps,
} from "@/app/lib/types/assessment";

const ACTION_CLASSES =
  "inline-flex h-6 cursor-pointer items-center gap-1 rounded text-xs font-medium text-accent-primary hover:underline";

function resultsHref(row: HomeRunRow): string {
  const { assessment } = row;
  const version = row.version === null ? "" : ` v${row.version}`;
  const title = `${assessment.experiment_name ?? "Run"} · ${row.assessorName}${version}`;
  const query = new URLSearchParams({ title, method: assessment.method });
  return `/assessment/results/${assessment.assessment_id}?${query}`;
}

export default function RunRowActions({ row, onRetried }: RunRowActionsProps) {
  const data = useAssessmentData();
  const { isRetrying, retry } = useRetryRun(row.assessment, onRetried);
  const href = resultsHref(row);
  const { submission_id: submissionId, total_items: totalItems } =
    row.assessment;

  const prefetchInputs = () => {
    if (!submissionId) return;
    void loadSubmissionInputs(data, submissionId, totalItems).catch(() => {});
  };

  return (
    <div className="flex items-center gap-4">
      {isRetryableStatus(row.assessment.status) && (
        <button
          type="button"
          onClick={() => void retry()}
          disabled={isRetrying}
          title="Run again with the same submission set and version"
          className={`${ACTION_CLASSES} disabled:cursor-not-allowed disabled:opacity-50`}
        >
          <RefreshIcon
            className={`size-3 ${isRetrying ? "animate-spin" : ""}`}
          />
          {isRetrying ? "Retrying…" : "Retry"}
        </button>
      )}
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        onMouseEnter={prefetchInputs}
        onFocus={prefetchInputs}
        className={ACTION_CLASSES}
      >
        View results <ChevronRightIcon className="size-3.5!" />
      </a>
    </div>
  );
}
