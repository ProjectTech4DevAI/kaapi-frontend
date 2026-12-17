"use client";

import {
  ChevronRightIcon,
  DownloadIcon,
  RefreshIcon,
} from "@/app/components/icons";
import { useAssessmentData } from "@/app/hooks";
import { useRetryRun } from "@/app/hooks/useRetryRun";
import { useRunDownload } from "@/app/hooks/useRunDownload";
import { TERMINAL_ASSESSMENT_STATUSES } from "@/app/lib/assessment/constants";
import {
  isRetryableStatus,
  normalizeStatus,
} from "@/app/lib/assessment/results";
import { loadSubmissionInputs } from "@/app/lib/assessment/submissionInputs";
import type {
  HomeRunRow,
  RunRowActionsProps,
} from "@/app/lib/types/assessment";

const ACTION_CLASSES =
  "inline-flex h-6 cursor-pointer items-center gap-1 rounded text-xs font-medium text-accent-primary hover:underline disabled:cursor-not-allowed disabled:opacity-50";

function runTitle(row: HomeRunRow): string {
  const version = row.version === null ? "" : ` v${row.version}`;
  return `${row.assessment.experiment_name ?? "Run"} · ${row.assessorName}${version}`;
}

function resultsHref(row: HomeRunRow, title: string): string {
  const { assessment } = row;
  const query = new URLSearchParams({ title, method: assessment.method });
  return `/assessment/results/${assessment.assessment_id}?${query}`;
}

export default function RunRowActions({ row, onRetried }: RunRowActionsProps) {
  const data = useAssessmentData();
  const title = runTitle(row);
  const { isRetrying, retry } = useRetryRun(row.assessment, onRetried);
  const { isDownloading, download } = useRunDownload(row.assessment, title);
  const href = resultsHref(row, title);
  const isFinished = TERMINAL_ASSESSMENT_STATUSES.has(
    normalizeStatus(row.assessment.status),
  );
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
          className={ACTION_CLASSES}
        >
          <RefreshIcon
            className={`size-3 ${isRetrying ? "animate-spin" : ""}`}
          />
          {isRetrying ? "Retrying…" : "Retry"}
        </button>
      )}
      {isFinished && (
        <button
          type="button"
          onClick={() => void download()}
          disabled={isDownloading}
          title="Download every row as CSV, with an error column for failed rows"
          className={ACTION_CLASSES}
        >
          <DownloadIcon className="size-3" />
          {isDownloading ? "Preparing…" : "Download"}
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
