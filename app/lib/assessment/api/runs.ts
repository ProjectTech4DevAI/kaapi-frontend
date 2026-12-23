import { apiFetch } from "@/app/lib/apiClient";
import { unwrapResponse } from "@/app/lib/utils";
import {
  ASSESSMENT_BATCH_ENDPOINT,
  RUNS_PAGE_LIMIT,
  SPREADSHEET_PREVIEW_ROW_LIMIT,
  TERMINAL_ASSESSMENT_STATUSES,
} from "@/app/lib/assessment/constants";
import { forgetRunFiles } from "@/app/lib/assessment/batchFileStream";
import { normalizeStatus } from "@/app/lib/assessment/results";
import { flattenBatchRow } from "@/app/lib/assessment/batchResults";
import {
  forEachBatchRow,
  loadBatchResults,
} from "@/app/lib/assessment/batchLoader";
import type {
  CreateResponse,
  AssessmentDetail,
  AssessmentResultsPayload,
  AssessmentRun,
  CreateRunInput,
  ListAssessmentsQuery,
  ResultsTarget,
  RunRowHandlers,
} from "@/app/lib/types/assessment";

// The backend answers 422 to a blank config_id or a version below 1.
function hasInvalidFilter(query: ListAssessmentsQuery): boolean {
  const { config_id: configId, version } = query;
  if (configId !== undefined && !String(configId).trim()) return true;
  return (
    version !== undefined &&
    (!Number.isInteger(version) || (version as number) < 1)
  );
}

function buildQuery(query: ListAssessmentsQuery): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value === undefined || value === null) continue;
    const text = String(value).trim();
    if (text) params.set(key, text);
  }
  const search = params.toString();
  return search ? `?${search}` : "";
}

export async function listAssessments(
  apiKey: string,
  query: ListAssessmentsQuery = {},
): Promise<AssessmentRun[]> {
  // A filter that can never match must not widen into "list everything".
  if (hasInvalidFilter(query)) return [];
  const limit = Math.min(query.limit ?? RUNS_PAGE_LIMIT, RUNS_PAGE_LIMIT);
  let offset = query.offset ?? 0;
  const runs = new Map<string, AssessmentRun>();
  while (true) {
    const response = await apiFetch<CreateResponse<AssessmentRun[]>>(
      `${ASSESSMENT_BATCH_ENDPOINT}${buildQuery({ ...query, limit, offset })}`,
      apiKey,
    );
    const page = Array.isArray(response)
      ? response
      : unwrapResponse(response, []);
    const previousSize = runs.size;
    for (const run of page) runs.set(run.assessment_id, run);
    if (
      query.limit !== undefined ||
      page.length < limit ||
      runs.size === previousSize
    )
      break;
    offset += page.length;
  }
  return [...runs.values()];
}

export async function getAssessmentDetail(
  apiKey: string,
  assessmentId: string,
): Promise<AssessmentDetail> {
  const response = await apiFetch<CreateResponse<AssessmentDetail>>(
    `${ASSESSMENT_BATCH_ENDPOINT}/${assessmentId}`,
    apiKey,
  );
  return unwrapResponse(response, {} as AssessmentDetail);
}

export async function createRun(
  apiKey: string,
  input: CreateRunInput,
): Promise<{ assessment_id: string }> {
  const response = await apiFetch<CreateResponse<{ assessment_id: string }>>(
    ASSESSMENT_BATCH_ENDPOINT,
    apiKey,
    {
      method: "POST",
      body: JSON.stringify({
        experiment_name: input.experiment_name,
        config: { id: input.config_id, version: input.config_version },
        input: { submission_doc_id: input.submission_id },
      }),
    },
  );
  const ack = unwrapResponse(response, {} as { assessment_id: string });
  if (!ack.assessment_id) throw new Error("Missing assessment ID");
  return ack;
}

export async function getRunResults(
  apiKey: string,
  target: ResultsTarget,
): Promise<AssessmentResultsPayload> {
  const detail = await getAssessmentDetail(apiKey, target.assessment_id);
  const loaded = await loadBatchResults(detail, SPREADSHEET_PREVIEW_ROW_LIMIT);
  // The finished payload is cached instead; keeping the parsed files too
  // would hold the same rows twice.
  if (TERMINAL_ASSESSMENT_STATUSES.has(normalizeStatus(detail.status))) {
    forgetRunFiles(detail.assessment_id);
  }
  return {
    status: detail.status,
    rows: loaded.rows.map(flattenBatchRow),
    total_items: detail.total_items ?? 0,
    total_rows: loaded.totalRows,
    counts: loaded.counts,
    inputHeaders: loaded.inputHeaders,
    stage: detail.stage ?? null,
    stage_status: detail.stage_status ?? null,
    error: loaded.runErrors[0] ?? null,
    submission_id: detail.submission_id ?? null,
    config: detail.config ?? null,
  };
}

export async function forEachRunRow(
  apiKey: string,
  assessmentId: string,
  handlers: RunRowHandlers,
): Promise<AssessmentDetail> {
  const detail = await getAssessmentDetail(apiKey, assessmentId);
  await handlers.onDetail?.(detail);
  await forEachBatchRow(
    detail,
    (row) => handlers.onRow(flattenBatchRow(row), row.input ?? null),
    (rows) => handlers.onOutputs?.(mapRows(rows, flattenBatchRow)),
  );
  return detail;
}

function* mapRows<T, U>(rows: Iterable<T>, map: (row: T) => U) {
  for (const row of rows) yield map(row);
}
