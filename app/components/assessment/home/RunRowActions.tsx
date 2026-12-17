"use client";

import {
  ChevronRightIcon,
  DownloadIcon,
  RefreshIcon,
} from "@/app/components/icons";
import { Button } from "@/app/components/ui";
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

const BUTTON_CLASSES = "gap-1! rounded! text-xs!";
const LINK_CLASSES =
  "inline-flex h-6 items-center gap-1 rounded text-xs font-medium text-accent-primary hover:underline";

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
        <Button
          type="button"
          variant="link"
          size="inline"
          onClick={() => void retry()}
          disabled={isRetrying}
          title="Run again with the same submission set and version"
          className={BUTTON_CLASSES}
        >
          <RefreshIcon
            className={`size-3 ${isRetrying ? "animate-spin" : ""}`}
          />
          {isRetrying ? "Retrying…" : "Retry"}
        </Button>
      )}
      {isFinished && (
        <Button
          type="button"
          variant="link"
          size="inline"
          onClick={() => void download()}
          disabled={isDownloading}
          title="Download every row as CSV, with an error column for failed rows"
          className={BUTTON_CLASSES}
        >
          <DownloadIcon className="size-3" />
          {isDownloading ? "Preparing…" : "Download"}
        </Button>
      )}
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        onMouseEnter={prefetchInputs}
        onFocus={prefetchInputs}
        className={LINK_CLASSES}
      >
        View results <ChevronRightIcon className="size-3.5!" />
      </a>
    </div>
  );
}
