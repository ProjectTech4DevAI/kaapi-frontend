"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useToast } from "@/app/hooks/useToast";
import { useAssessmentData } from "@/app/hooks/useAssessmentData";
import { useAssessmentFeatureGuard } from "@/app/hooks/useAssessmentFeatureGuard";
import { useRunUpdates } from "@/app/hooks/useRunUpdates";
import { TERMINAL_ASSESSMENT_STATUSES } from "@/app/lib/assessment/constants";
import { loadAssessorSummaries } from "@/app/lib/assessment/sort";
import {
  getAsyncErrorMessage,
  normalizeStatus,
} from "@/app/lib/assessment/results";
import type {
  AssessmentRun,
  AssessorSummary,
  AssessorVersion,
  UseAssessmentHomeDataResult,
} from "@/app/lib/types/assessment";

export function useAssessmentHomeData(): UseAssessmentHomeDataResult {
  const toast = useToast();
  const data = useAssessmentData();
  const { guard } = useAssessmentFeatureGuard();

  const [assessors, setAssessors] = useState<AssessorSummary[]>([]);
  const [assessments, setAssessments] = useState<AssessmentRun[]>([]);
  const [versionsByAssessor, setVersionsByAssessor] = useState<
    Record<string, AssessorVersion[]>
  >({});
  const [isLoading, setIsLoading] = useState(true);
  const [runError, setRunError] = useState<string | null>(null);
  const [assessorError, setAssessorError] = useState<string | null>(null);
  const assessorRequest = useRef(0);
  const runRequest = useRef(0);
  const [deletingKey, setDeletingKey] = useState<string | null>(null);
  const isMountedRef = useRef(true);

  const loadAssessments = useCallback(async (): Promise<boolean> => {
    const id = ++runRequest.current;
    try {
      const next = await data.listAssessments();
      if (!isMountedRef.current || id !== runRequest.current) return true;
      setAssessments(next);
      setRunError(null);
      return true;
    } catch (caught) {
      if (guard(caught)) return true;
      if (!isMountedRef.current || id !== runRequest.current) return true;
      setRunError(getAsyncErrorMessage("load assessments", caught));
      return false;
    }
  }, [data, guard]);

  const loadAssessors = useCallback(async () => {
    const id = ++assessorRequest.current;
    try {
      const items = await loadAssessorSummaries(data);
      if (!isMountedRef.current || id !== assessorRequest.current) return;
      setAssessorError(null);
      setAssessors(items);
    } catch (caught) {
      if (guard(caught)) return;
      if (isMountedRef.current) {
        if (id === assessorRequest.current)
          setAssessorError(getAsyncErrorMessage("load assessors", caught));
      }
    }
  }, [data, guard]);

  const refresh = useCallback(async () => {
    await Promise.all([loadAssessors(), loadAssessments()]);
    if (isMountedRef.current) setIsLoading(false);
  }, [loadAssessments, loadAssessors]);

  const loadVersions = useCallback(
    async (configId: string) => {
      try {
        const versions = await data.listAssessorVersions(configId);
        if (isMountedRef.current) {
          setVersionsByAssessor((current) => ({
            ...current,
            [configId]: versions,
          }));
        }
        return versions;
      } catch (caught) {
        toast.error(getAsyncErrorMessage("load versions", caught));
        return [];
      }
    },
    [data, toast],
  );

  const deleteAssessor = useCallback(
    async (configId: string) => {
      setDeletingKey(configId);
      try {
        await data.deleteAssessor(configId);
        setVersionsByAssessor(({ [configId]: _dropped, ...rest }) => rest);
        setAssessors((items) => items.filter((item) => item.id !== configId));
        await loadAssessors();
        toast.success("Assessor deleted");
        return true;
      } catch (caught) {
        toast.error(getAsyncErrorMessage("delete assessor", caught));
        return false;
      } finally {
        if (isMountedRef.current) setDeletingKey(null);
      }
    },
    [data, loadAssessors, toast],
  );

  const deleteAssessorVersion = useCallback(
    async (configId: string, version: number) => {
      setDeletingKey(`${configId}:v${version}`);
      try {
        await data.deleteAssessorVersion(configId, version);
        await loadVersions(configId);
        toast.success(`Version v${version} deleted`);
        return true;
      } catch (caught) {
        toast.error(getAsyncErrorMessage("delete version", caught));
        return false;
      } finally {
        if (isMountedRef.current) setDeletingKey(null);
      }
    },
    [data, loadVersions, toast],
  );

  useEffect(() => {
    isMountedRef.current = true;
    void refresh();
    return () => {
      isMountedRef.current = false;
    };
  }, [refresh]);

  const activeRunIds = useMemo(
    () =>
      assessments
        .filter(
          (run) =>
            !TERMINAL_ASSESSMENT_STATUSES.has(normalizeStatus(run.status)),
        )
        .map((run) => run.assessment_id),
    [assessments],
  );
  useRunUpdates(activeRunIds, ({ assessment_id }) => {
    data.forgetRun(assessment_id);
    return loadAssessments();
  });

  return {
    assessors,
    assessments,
    versionsByAssessor,
    loadVersions,
    deleteAssessor,
    deleteAssessorVersion,
    deletingKey,
    isLoading,
    error: assessorError ?? runError,
    refresh,
  };
}
