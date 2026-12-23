"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useToast } from "@/app/hooks/useToast";
import { useAssessmentData } from "@/app/hooks/useAssessmentData";
import { useRunUpdates } from "@/app/hooks/useRunUpdates";
import {
  getAsyncErrorMessage,
  normalizeStatus,
} from "@/app/lib/assessment/results";
import {
  loadRunView,
  runViewRows,
  runViewTable,
} from "@/app/lib/assessment/runView";
import {
  SPREADSHEET_PREVIEW_CELL_CHAR_LIMIT,
  SPREADSHEET_PREVIEW_ROW_LIMIT,
  TERMINAL_ASSESSMENT_STATUSES,
} from "@/app/lib/assessment/constants";
import type {
  OwnedValue,
  ResultsTarget,
  RunView,
  UseRunResultsResult,
} from "@/app/lib/types/assessment";

const PREVIEW = {
  rowLimit: SPREADSHEET_PREVIEW_ROW_LIMIT,
  cellCharLimit: SPREADSHEET_PREVIEW_CELL_CHAR_LIMIT,
};

const sameView = (a: RunView, b: RunView) =>
  a.payload === b.payload &&
  a.outputSchema === b.outputSchema &&
  a.inputs === b.inputs;

export function useRunResults(
  target: ResultsTarget | null,
): UseRunResultsResult {
  const toast = useToast();
  const data = useAssessmentData();
  const [view, setView] = useState<OwnedValue<RunView> | null>(null);
  const [error, setError] = useState<OwnedValue<string> | null>(null);
  const warnedRef = useRef<string | null>(null);

  const assessmentId = target?.assessment_id ?? null;
  const method = target?.method ?? null;
  const targetKey = assessmentId && method ? `${assessmentId}:${method}` : null;
  const targetRef = useRef(targetKey);
  useEffect(() => {
    targetRef.current = targetKey;
  }, [targetKey]);

  const load = useCallback(async (): Promise<boolean> => {
    if (!assessmentId || !method) return true;
    const startedFor = `${assessmentId}:${method}`;
    try {
      const next = await loadRunView(data, {
        assessment_id: assessmentId,
        method,
      });
      if (targetRef.current !== startedFor) return true;
      setError(null);
      // The cache hands back the same references for an unchanged run, so a
      // refresh with no new data does not rebuild the spreadsheet.
      setView((prev) =>
        prev?.owner === startedFor && sameView(prev.value, next)
          ? prev
          : { owner: startedFor, value: next },
      );
      if (
        next.payload.total_rows > SPREADSHEET_PREVIEW_ROW_LIMIT &&
        warnedRef.current !== startedFor
      ) {
        warnedRef.current = startedFor;
        toast.warning(
          `Preview is capped at ${SPREADSHEET_PREVIEW_ROW_LIMIT} of ${next.payload.total_rows} rows. Use Download to get the full file.`,
        );
      }
      return true;
    } catch (caught) {
      if (targetRef.current !== startedFor) return true;
      setError({
        owner: startedFor,
        value: getAsyncErrorMessage("load results", caught),
      });
      return false;
    }
  }, [assessmentId, data, method, toast]);

  useEffect(() => {
    void load();
  }, [load]);

  const own = ownedBy(view, targetKey);
  const ownError = ownedBy(error, targetKey);
  const derived = useMemo(() => deriveView(own), [own]);
  useRunUpdates(derived.isActive && assessmentId ? [assessmentId] : [], () => {
    if (assessmentId) data.forgetRun(assessmentId);
    return load();
  });

  return {
    ...derived,
    isLoading: targetKey !== null && !own && !ownError,
    error: targetKey ? ownError : "Invalid assessment id.",
  };
}

const ownedBy = <T>(owned: OwnedValue<T> | null, owner: string | null) =>
  owned && owned.owner === owner ? owned.value : null;

function deriveView(view: RunView | null) {
  if (!view) return EMPTY_VIEW;
  const { payload } = view;
  const table = runViewTable(view, PREVIEW);
  return {
    results: runViewRows(view),
    headers: table.headers,
    rows: table.rows,
    status: payload.status,
    counts: payload.counts,
    progress: {
      stage: payload.stage,
      stageStatus: payload.stage_status,
      error: payload.error,
    },
    totalItems: payload.total_rows,
    isActive: !TERMINAL_ASSESSMENT_STATUSES.has(
      normalizeStatus(payload.status),
    ),
  };
}

const EMPTY_VIEW = {
  results: [],
  headers: [],
  rows: [],
  status: null,
  counts: null,
  progress: null,
  totalItems: 0,
  isActive: false,
};
