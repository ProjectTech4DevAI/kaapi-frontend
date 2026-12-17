import {
  addErrorRecord,
  isJsonlUrl,
  parseAssessmentText,
  parseInputRow,
  parseProviderLine,
  parseTopicRelevance,
} from "@/app/lib/assessment/batchFiles";
import { cachedFile, forEachLine } from "@/app/lib/assessment/batchFileStream";
import {
  NO_OUTPUT_ROW_ERROR,
  TERMINAL_ASSESSMENT_STATUSES,
} from "@/app/lib/assessment/constants";
import { normalizeStatus } from "@/app/lib/assessment/results";
import type {
  AssessmentDetail,
  BatchAssessmentCell,
  BatchCounts,
  BatchErrorRecords,
  BatchPreFilterVerdict,
  BatchResultRow,
  BatchResultsLoad,
} from "@/app/lib/types/assessment";

interface RunFiles {
  input?: Record<string, unknown>[];
  verdicts?: Map<number, BatchPreFilterVerdict>;
  cells?: Map<number, BatchAssessmentCell>;
  errors?: BatchErrorRecords;
}

interface RunState {
  settled: boolean;
  error: string | null;
}

function loadInput(id: string, url: string) {
  return cachedFile(id, url, async () => {
    const rows: Record<string, unknown>[] = [];
    await forEachLine(url, (line) => rows.push(parseInputRow(line)));
    return rows;
  });
}

function loadTopicRelevance(id: string, url: string) {
  return cachedFile(id, url, async () => {
    const verdicts = new Map<number, BatchPreFilterVerdict>();
    await forEachLine(url, (line) => {
      const parsed = parseProviderLine(line);
      if (parsed)
        verdicts.set(parsed.rowIndex, parseTopicRelevance(parsed.text));
    });
    return verdicts;
  });
}

function loadAssessment(id: string, url: string) {
  return cachedFile(id, url, async () => {
    const cells = new Map<number, BatchAssessmentCell>();
    await forEachLine(url, (line) => {
      const parsed = parseProviderLine(line);
      if (!parsed) return;
      cells.set(
        parsed.rowIndex,
        parsed.text === null
          ? { error: parsed.error ?? "empty output" }
          : { value: parseAssessmentText(parsed.text) },
      );
    });
    return cells;
  });
}

function loadErrors(id: string, url: string) {
  return cachedFile(id, url, async () => {
    const records: BatchErrorRecords = { rowErrors: new Map(), runErrors: [] };
    await forEachLine(url, (line) => addErrorRecord(records, line));
    return records;
  });
}

async function loadRunFiles(detail: AssessmentDetail): Promise<RunFiles> {
  const id = detail.assessment_id;
  const { input, topic_relevance, assessment, errors } = detail.files ?? {};
  const [inputRows, verdicts, cells, errorRecords] = await Promise.all([
    input && isJsonlUrl(input) ? loadInput(id, input) : undefined,
    topic_relevance ? loadTopicRelevance(id, topic_relevance) : undefined,
    assessment ? loadAssessment(id, assessment) : undefined,
    errors ? loadErrors(id, errors) : undefined,
  ]);
  return { input: inputRows, verdicts, cells, errors: errorRecords };
}

// Why a finished, ungated row has no assessment when no file names a cause.
function missingOutputReason(
  index: number,
  files: RunFiles,
  run: RunState,
): string | null {
  if (!run.settled) return null;
  if (files.cells) return files.cells.has(index) ? null : NO_OUTPUT_ROW_ERROR;
  return run.error;
}

function buildRow(
  index: number,
  files: RunFiles,
  run: RunState,
): BatchResultRow {
  const verdict = files.verdicts?.get(index);
  const cell = files.cells?.get(index);
  const gated = verdict?.verdict === false;
  const assessment = !gated && cell && "value" in cell ? cell.value : null;
  const providerError = !gated && cell && "error" in cell ? cell.error : null;
  const rowError =
    providerError ??
    files.errors?.rowErrors.get(index) ??
    missingOutputReason(index, files, run);

  return {
    row_index: index,
    input: files.input?.[index] ?? null,
    output: {
      assessment,
      pre_filter: verdict ? { topic_relevance: verdict } : null,
    },
    error: gated || assessment !== null ? null : rowError,
    settled: run.settled,
  };
}

function countRows(rows: BatchResultRow[]): BatchCounts {
  const counts: BatchCounts = { assessed: 0, filtered: 0, errors: 0 };
  for (const row of rows) {
    if (row.output.pre_filter?.topic_relevance?.verdict === false)
      counts.filtered += 1;
    else if (row.error) counts.errors += 1;
    else if (row.output.assessment != null) counts.assessed += 1;
  }
  return counts;
}

function runErrors(detail: AssessmentDetail, files: RunFiles): string[] {
  const fromFile = (files.errors?.runErrors ?? []).filter(
    (message) => message !== detail.error,
  );
  return detail.error ? [detail.error, ...fromFile] : fromFile;
}

// Rows 0..total_items-1 assembled from whichever run files exist yet.
export async function loadBatchResults(
  detail: AssessmentDetail,
): Promise<BatchResultsLoad> {
  const files = await loadRunFiles(detail);
  const errors = runErrors(detail, files);
  const run: RunState = {
    settled: TERMINAL_ASSESSMENT_STATUSES.has(normalizeStatus(detail.status)),
    error: errors[0] ?? null,
  };
  const total = Math.max(detail.total_items ?? 0, files.input?.length ?? 0);
  const rows = Array.from({ length: total }, (_, index) =>
    buildRow(index, files, run),
  );

  return {
    rows,
    counts: countRows(rows),
    inputHeaders: Object.keys(files.input?.[0] ?? {}),
    runErrors: errors,
  };
}
