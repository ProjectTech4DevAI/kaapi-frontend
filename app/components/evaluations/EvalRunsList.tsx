"use client";

import {
  ClipboardIcon,
  CloseIcon,
  PlusIcon,
  RefreshIcon,
} from "@/app/components/icons";
import { Button, Select } from "@/app/components/ui";
import { RunsListSkeleton } from "@/app/components";
import { EvalJob, AssistantConfig } from "@/app/lib/types/evaluation";
import type { IterationLoopFilter } from "@/app/lib/types/evaluationIteration";
import EvalRunCard from "./EvalRunCard";

interface EvalRunsListProps {
  evalJobs: EvalJob[];
  assistantConfigs: Map<string, AssistantConfig>;
  isLoading: boolean;
  error: string | null;
  statusFilter: string;
  onStatusFilterChange: (filter: string) => void;
  onRefresh: () => void;
  onCreateNew?: () => void;
  loopFilter?: IterationLoopFilter | null;
  onLoopSelect?: (filter: IterationLoopFilter) => void;
  onClearLoopFilter?: () => void;
}

export default function EvalRunsList({
  evalJobs,
  assistantConfigs,
  isLoading,
  error,
  statusFilter,
  onStatusFilterChange,
  onRefresh,
  onCreateNew,
  loopFilter,
  onLoopSelect,
  onClearLoopFilter,
}: EvalRunsListProps) {
  const loopJobs = loopFilter
    ? evalJobs.filter((job) => job.run_name?.startsWith(loopFilter.prefix))
    : evalJobs;
  const filteredJobs =
    statusFilter === "all"
      ? loopJobs
      : loopJobs.filter((job) => job.status.toLowerCase() === statusFilter);

  return (
    <div className="flex-1 flex flex-col overflow-hidden bg-bg-secondary">
      <div className="flex-1 overflow-auto p-4">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-semibold text-text-primary">
            Evaluation Runs
          </h2>
          <div className="flex items-center gap-2">
            <Select
              value={statusFilter}
              onChange={(e) => onStatusFilterChange(e.target.value)}
              options={[
                { value: "all", label: "All Status" },
                { value: "completed", label: "Completed" },
                { value: "processing", label: "Processing" },
                { value: "pending", label: "Pending" },
                { value: "failed", label: "Failed" },
              ]}
            />
            <button
              onClick={onRefresh}
              disabled={isLoading}
              className="p-1.5 rounded text-text-secondary cursor-pointer disabled:cursor-not-allowed disabled:opacity-50"
              aria-label="Refresh evaluations"
            >
              <RefreshIcon
                className={`w-4 h-4 -scale-x-100 ${isLoading ? "animate-spin" : ""}`}
              />
            </button>
            {onCreateNew && (
              <Button
                variant="primary"
                size="sm"
                onClick={onCreateNew}
                className="lg:hidden"
              >
                <PlusIcon className="w-4 h-4" />
                New
              </Button>
            )}
          </div>
        </div>

        {loopFilter && (
          <div className="mb-3 flex items-center justify-between gap-3 rounded-lg px-3 py-2 bg-accent-primary/5 border border-accent-subtle/60">
            <p className="text-xs text-text-primary min-w-0 truncate">
              Showing rounds of iteration loop{" "}
              <span className="font-semibold">{loopFilter.label}</span>
            </p>
            <button
              type="button"
              onClick={onClearLoopFilter}
              className="inline-flex items-center gap-1 shrink-0 text-xs font-medium text-accent-primary cursor-pointer"
            >
              <CloseIcon className="w-3.5 h-3.5" />
              Show all runs
            </button>
          </div>
        )}

        <div className="rounded-lg overflow-visible bg-bg-primary shadow-sm">
          {isLoading && evalJobs.length === 0 && <RunsListSkeleton />}

          {error && (
            <div className="p-4">
              <div className="rounded-lg p-3 bg-status-error-bg">
                <p className="text-sm text-status-error-text">Error: {error}</p>
              </div>
            </div>
          )}

          {!isLoading && evalJobs.length === 0 && !error && (
            <div className="p-16 text-center">
              <ClipboardIcon className="w-12 h-12 mx-auto mb-3 text-border" />
              <p className="text-sm font-medium mb-1 text-text-primary">
                No evaluation runs yet
              </p>
              <p className="text-xs text-text-secondary">
                Select a dataset and configuration, then run your first
                evaluation
              </p>
            </div>
          )}

          {evalJobs.length > 0 &&
            (filteredJobs.length > 0 ? (
              <div className="p-4 space-y-3">
                {filteredJobs.map((job) => (
                  <EvalRunCard
                    key={job.id}
                    job={job}
                    onLoopSelect={onLoopSelect}
                    assistantConfig={
                      job.assistant_id
                        ? assistantConfigs.get(job.assistant_id)
                        : undefined
                    }
                  />
                ))}
              </div>
            ) : (
              <div className="p-16 text-center">
                <p className="text-sm font-medium mb-1 text-text-primary">
                  {loopFilter && statusFilter === "all"
                    ? "No rounds yet"
                    : `No ${statusFilter} runs`}
                </p>
                <p className="text-xs text-text-secondary">
                  {loopFilter && statusFilter === "all"
                    ? "This loop's first round has not been created yet. Refresh in a moment."
                    : `No evaluation runs with status "${statusFilter}"`}
                </p>
              </div>
            ))}
        </div>
      </div>
    </div>
  );
}
