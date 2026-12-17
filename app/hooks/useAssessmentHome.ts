"use client";

import { useCallback, useMemo, useRef, useState } from "react";
import { useAssessmentHomeData } from "@/app/hooks/useAssessmentHomeData";
import {
  buildHomeRunRows,
  buildRunFilterOptions,
  buildRunStatusOptions,
  matchesRunFilter,
  versionFilterValue,
} from "@/app/lib/assessment/home";
import { sortHomeItems } from "@/app/lib/assessment/sort";
import {
  ASSESSORS_PER_PAGE,
  RUNS_PER_PAGE,
} from "@/app/lib/assessment/constants";
import { paginate } from "@/app/lib/utils/assessment";
import {
  RUN_FILTER_ALL,
  type AssessorSelection,
  type HomeSort,
  type RunFilterValue,
  type UseAssessmentHomeResult,
} from "@/app/lib/types/assessment";

export function useAssessmentHome(
  initialSelection: AssessorSelection | null = null,
): UseAssessmentHomeResult {
  const source = useAssessmentHomeData();
  const [selection, setSelection] = useState<AssessorSelection | null>(
    initialSelection,
  );
  const [expandedAssessorIds, setExpandedAssessorIds] = useState<Set<string>>(
    new Set(),
  );
  const [assessorPage, setAssessorPage] = useState(1);
  const [assessorSearch, setAssessorSearch] = useState("");
  const [assessorSort, setAssessorSort] = useState<HomeSort>("updated");
  const [runStatus, setRunStatus] = useState("");
  const [runSort, setRunSort] = useState<HomeSort>("newest");
  const [runPage, setRunPage] = useState(1);
  const [runFilter, setRunFilter] = useState<RunFilterValue>(
    initialSelection
      ? versionFilterValue(initialSelection.configId, initialSelection.version)
      : RUN_FILTER_ALL,
  );

  const { assessors, assessments, versionsByAssessor, loadVersions } = source;

  const selectionRequest = useRef(0);
  const applySelection = useCallback((next: AssessorSelection | null) => {
    selectionRequest.current++;
    setSelection(next);
    setRunFilter(
      next ? versionFilterValue(next.configId, next.version) : RUN_FILTER_ALL,
    );
    setRunPage(1);
  }, []);

  const selectAssessor = useCallback(
    (configId: string) => {
      if (selection?.configId === configId) {
        applySelection(null);
        return;
      }
      const id = ++selectionRequest.current;
      const known = versionsByAssessor[configId];
      const resolve = known ? Promise.resolve(known) : loadVersions(configId);
      void resolve.then((versions) => {
        const latest = versions[0]?.version;
        if (latest && id === selectionRequest.current)
          applySelection({ configId, version: latest });
      });
    },
    [applySelection, loadVersions, selection, versionsByAssessor],
  );

  const deleteAssessor = useCallback(
    async (configId: string) => {
      const id = selectionRequest.current;
      if (
        !(await source.deleteAssessor(configId)) ||
        id !== selectionRequest.current
      )
        return;
      if (selection?.configId === configId) applySelection(null);
    },
    [applySelection, selection, source],
  );

  const deleteAssessorVersion = useCallback(
    async (configId: string, version: number) => {
      const id = selectionRequest.current;
      if (
        !(await source.deleteAssessorVersion(configId, version)) ||
        id !== selectionRequest.current
      )
        return;
      if (selection?.configId === configId && selection.version === version) {
        applySelection(null);
      }
    },
    [applySelection, selection, source],
  );

  const selectVersion = useCallback(
    (configId: string, version: number) => {
      const isSelected =
        selection?.configId === configId && selection.version === version;
      applySelection(isSelected ? null : { configId, version });
    },
    [applySelection, selection],
  );

  const toggleAssessorExpanded = useCallback(
    (configId: string) => {
      setExpandedAssessorIds((current) => {
        const next = new Set(current);
        if (next.has(configId)) next.delete(configId);
        else next.add(configId);
        return next;
      });
      if (!versionsByAssessor[configId]) loadVersions(configId);
    },
    [loadVersions, versionsByAssessor],
  );

  const changeRunFilter = useCallback((value: RunFilterValue) => {
    setRunFilter(value);
    setRunPage(1);
  }, []);

  const assessorSlice = useMemo(() => {
    const query = assessorSearch.trim().toLowerCase();
    const matches = assessors.filter((item) =>
      item.name.toLowerCase().startsWith(query),
    );
    return paginate(
      sortHomeItems(matches, assessorSort),
      assessorPage,
      ASSESSORS_PER_PAGE,
    );
  }, [assessors, assessorSearch, assessorSort, assessorPage]);

  const runSlice = useMemo(() => {
    const rows = buildHomeRunRows(
      sortHomeItems(assessments, runSort),
      assessors,
    ).filter(
      (row) =>
        matchesRunFilter(row, runFilter) &&
        (!runStatus || row.assessment.status === runStatus),
    );
    return paginate(rows, runPage, RUNS_PER_PAGE);
  }, [assessments, assessors, runFilter, runPage, runSort, runStatus]);

  const runFilterOptions = useMemo(
    () => buildRunFilterOptions(assessors, assessments, selection),
    [assessments, assessors, selection],
  );

  return {
    isLoading: source.isLoading,
    error: source.error,
    refresh: source.refresh,
    assessors: assessorSlice.items,
    selectedAssessor: assessors.find((item) => item.id === selection?.configId),
    assessorTotal: assessorSlice.total,
    loadVersions,
    runStatus,
    setRunStatus: (status) => {
      setRunStatus(status);
      setRunPage(1);
    },
    runStatusOptions: buildRunStatusOptions(assessments, runStatus),
    hasPrevAssessors: assessorSlice.page > 1,
    hasNextAssessors: assessorSlice.page < assessorSlice.pages,
    showPrevAssessors: () => setAssessorPage(assessorSlice.page - 1),
    showNextAssessors: () => setAssessorPage(assessorSlice.page + 1),
    assessorSearch,
    setAssessorSearch: (value) => {
      setAssessorSearch(value);
      setAssessorPage(1);
    },
    assessorSort,
    setAssessorSort: (value) => {
      setAssessorSort(value);
      setAssessorPage(1);
    },
    runSort,
    setRunSort: (value) => {
      setRunSort(value);
      setRunPage(1);
    },
    expandedAssessorIds,
    toggleAssessorExpanded,
    versionsByAssessor,
    selection,
    selectAssessor,
    selectVersion,
    deleteAssessor,
    deleteAssessorVersion,
    deletingKey: source.deletingKey,
    runSlice,
    runFilter,
    setRunFilter: changeRunFilter,
    runFilterOptions,
    gotoRunPage: setRunPage,
  };
}
