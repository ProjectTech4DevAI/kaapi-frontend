"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useToast } from "@/app/hooks/useToast";
import { useAssessmentData } from "@/app/hooks/useAssessmentData";
import { useVisiblePolling } from "@/app/hooks/useVisiblePolling";
import {
  getAsyncErrorMessage,
  jsonResultsToTableData,
  normalizeStatus,
} from "@/app/lib/assessment/results";
import {
  buildColumnOrder,
  mergeSubmissionInputs,
} from "@/app/lib/assessment/inputJoin";
import { loadSubmissionInputs } from "@/app/lib/assessment/submissionInputs";
import {
  RESULTS_POLL_INTERVAL_MS,
  SPREADSHEET_PREVIEW_ROW_LIMIT,
  TERMINAL_ASSESSMENT_STATUSES,
} from "@/app/lib/assessment/constants";
import type {
  AssessmentConfigRef,
  AssessmentStatusValue,
  BatchCounts,
  FlatResultRow,
  RunProgress,
  OwnedValue,
  ResultsTarget,
  SubmissionInputs,
  UseRunResultsResult,
} from "@/app/lib/types/assessment";

export function useRunResults(
  target: ResultsTarget | null,
): UseRunResultsResult {
  const toast = useToast();
  const data = useAssessmentData();
  const [results, setResults] = useState<FlatResultRow[]>([]);
  const [status, setStatus] = useState<AssessmentStatusValue | null>(null);
  const [counts, setCounts] = useState<BatchCounts | null>(null);
  const [totalItems, setTotalItems] = useState(0);
  const [inputHeaders, setInputHeaders] = useState<string[]>([]);
  const [progress, setProgress] = useState<RunProgress | null>(null);
  const [submissionId, setSubmissionId] = useState<string | null>(null);
  const [config, setConfig] = useState<AssessmentConfigRef | null>(null);
  const [inputs, setInputs] = useState<OwnedValue<SubmissionInputs> | null>(
    null,
  );
  const [outputSchema, setOutputSchema] = useState<OwnedValue<Record<
    string,
    unknown
  > | null> | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const warnedRef = useRef(false);
  const targetRef = useRef<string | null>(null);

  const assessmentId = target?.assessment_id ?? null;
  const method = target?.method ?? null;
  const targetKey = assessmentId && method ? `${assessmentId}:${method}` : null;
  const configKey = config ? `${config.id}@${config.version}` : null;

  const load = useCallback(async () => {
    if (!assessmentId || !method) return;
    const startedFor = `${assessmentId}:${method}`;
    const isStale = () => targetRef.current !== startedFor;
    try {
      const payload = await data.getRunResults({
        assessment_id: assessmentId,
        method,
      });
      if (isStale()) return;

      setResults(payload.rows);
      setStatus(payload.status);
      setCounts(payload.counts);
      setTotalItems(payload.total_items);
      setInputHeaders(payload.inputHeaders);
      setProgress({
        stage: payload.stage,
        stageStatus: payload.stage_status,
        error: payload.error,
      });
      setSubmissionId(payload.submission_id);
      setConfig(payload.config);
      setError(null);

      if (
        payload.rows.length > SPREADSHEET_PREVIEW_ROW_LIMIT &&
        !warnedRef.current
      ) {
        warnedRef.current = true;
        toast.warning(
          `Preview capped at ${SPREADSHEET_PREVIEW_ROW_LIMIT} rows. Download CSV for full data.`,
        );
      }
    } catch (caught) {
      if (!isStale()) setError(getAsyncErrorMessage("load results", caught));
    } finally {
      if (!isStale()) setIsLoading(false);
    }
  }, [assessmentId, data, method, toast]);

  useEffect(() => {
    if (!assessmentId || !targetKey) {
      setError("Invalid assessment id.");
      setIsLoading(false);
      return;
    }

    targetRef.current = targetKey;
    setResults([]);
    setStatus(null);
    setCounts(null);
    setTotalItems(0);
    setInputHeaders([]);
    setProgress(null);
    setSubmissionId(null);
    setConfig(null);
    warnedRef.current = false;
    setIsLoading(true);
    void load();

    return () => {
      targetRef.current = null;
    };
  }, [assessmentId, load, targetKey]);

  useEffect(() => {
    // Rows already carry their input columns when the run's input file was
    // readable; the submission preview is only the fallback for old uploads.
    if (!submissionId || inputHeaders.length > 0) return;
    let cancelled = false;

    void loadSubmissionInputs(data, submissionId, totalItems)
      .then((loaded) => {
        if (!cancelled && loaded.records.length > 0) {
          setInputs({ owner: submissionId, value: loaded });
        }
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, [data, inputHeaders, submissionId, totalItems]);

  useEffect(() => {
    if (!config?.id || !configKey) return;
    let cancelled = false;

    void data
      .getAssessorVersion(config.id, config.version)
      .then((version) => {
        if (!cancelled) {
          setOutputSchema({ owner: configKey, value: version.output_schema });
        }
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, [config?.id, config?.version, configKey, data]);

  const ownInputs =
    inputs && inputs.owner === submissionId ? inputs.value : null;
  const ownSchema =
    outputSchema && outputSchema.owner === configKey
      ? outputSchema.value
      : null;

  const joined = useMemo(
    () => (ownInputs ? mergeSubmissionInputs(results, ownInputs) : results),
    [ownInputs, results],
  );

  const table = useMemo(
    () =>
      jsonResultsToTableData(joined, {
        rowLimit: SPREADSHEET_PREVIEW_ROW_LIMIT,
        columnOrder: buildColumnOrder(
          inputHeaders.length > 0 ? inputHeaders : (ownInputs?.headers ?? []),
          ownSchema,
        ),
      }),
    [joined, inputHeaders, ownInputs, ownSchema],
  );

  const isPolling =
    status !== null &&
    !TERMINAL_ASSESSMENT_STATUSES.has(normalizeStatus(status));

  useVisiblePolling(load, RESULTS_POLL_INTERVAL_MS, { enabled: isPolling });

  return {
    results: joined,
    headers: table.headers,
    rows: table.rows,
    status,
    counts,
    progress,
    totalItems,
    isPolling,
    isLoading,
    error,
  };
}
