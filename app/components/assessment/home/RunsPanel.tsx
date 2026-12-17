"use client";

import { Button, Select, SortSelect } from "@/app/components/ui";
import { PlusIcon } from "@/app/components/icons";
import RunRow from "./RunRow";
import HomePanel from "./HomePanel";
import { HOME_SORT_OPTIONS } from "@/app/lib/assessment/constants";
import type { RunsPanelProps } from "@/app/lib/types/assessment";

export default function RunsPanel({ home, onNewRun }: RunsPanelProps) {
  const { runSlice, selection } = home;
  const assessorName = home.selectedAssessor?.name;

  return (
    <HomePanel
      title="Runs"
      className="min-h-0 flex-1 bg-bg-secondary"
      countLabel={`${runSlice.total}`}
      page={runSlice.page}
      pages={runSlice.pages}
      onGoto={home.gotoRunPage}
      banner={
        <>
          <Select
            aria-label="Filter by status"
            value={home.runStatus}
            options={home.runStatusOptions}
            onChange={(event) => home.setRunStatus(event.target.value)}
            className="h-9 min-w-0 flex-1 rounded-lg! text-[13px]!"
          />
          <SortSelect
            ariaLabel="Sort runs by"
            options={HOME_SORT_OPTIONS}
            value={home.runSort}
            onChange={home.setRunSort}
          />
        </>
      }
      headerActions={
        <Button
          size="sm"
          className="shrink-0 rounded-lg!"
          disabled={!selection}
          onClick={onNewRun}
          title={
            selection
              ? `Run ${assessorName ?? "this assessor"} v${selection.version} on a submission set`
              : "Select an assessor version on the left to start a run"
          }
        >
          <PlusIcon className="w-3.5 h-3.5" />
          New run
        </Button>
      }
    >
      {runSlice.items.map((row) => (
        <RunRow
          key={row.assessment.assessment_id}
          row={row}
          onRetried={home.refresh}
        />
      ))}

      {runSlice.items.length === 0 && (
        <p
          role="status"
          className="py-12 text-center text-[13px] text-text-secondary"
        >
          {home.runStatus
            ? "No runs match these filters."
            : selection
              ? "No runs yet for this version — start one with New run."
              : "No runs for this filter. Select an assessor version on the left to start one."}
        </p>
      )}
    </HomePanel>
  );
}
