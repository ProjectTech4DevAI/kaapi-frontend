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

const GATED = 1;
const HAS_VALUE = 2;
const HAS_CELL = 4;

interface IndexedFile<T> {
  rowLimit: number;
  kept: Map<number, T>;
  flags: Uint8Array;
  size: number;
}

interface InputFile {
  rows: Record<string, unknown>[];
  headers: string[];
  count: number;
}

interface RunFiles {
  input?: InputFile;
  verdicts?: IndexedFile<BatchPreFilterVerdict>;
  cells?: IndexedFile<BatchAssessmentCell>;
  errors?: BatchErrorRecords;
}

interface RunState {
  settled: boolean;
  error: string | null;
}

interface LoadMode {
  rowLimit: number;
  cache: boolean;
  skipInput?: boolean;
}

function record<T>(
  file: IndexedFile<T>,
  index: number,
  flag: number,
  value: T,
): void {
  if (index >= file.flags.length) {
    const grown = new Uint8Array(Math.max(index + 1, file.flags.length * 2));
    grown.set(file.flags);
    file.flags = grown;
  }
  file.flags[index] |= flag;
  file.size = Math.max(file.size, index + 1);
  if (index < file.rowLimit) file.kept.set(index, value);
}

const newIndexed = <T>(rowLimit: number): IndexedFile<T> => ({
  rowLimit,
  kept: new Map(),
  flags: new Uint8Array(1024),
  size: 0,
});

function readFile<T>(
  id: string,
  url: string,
  mode: LoadMode,
  parse: () => Promise<T>,
) {
  return mode.cache ? cachedFile(id, url, parse) : parse();
}

function loadInput(id: string, url: string, mode: LoadMode) {
  return readFile(id, url, mode, async () => {
    const input: InputFile = { rows: [], headers: [], count: 0 };
    // Input rows are in order, so the rest of the file is not needed.
    await forEachLine(url, (line) => {
      input.rows.push(parseInputRow(line));
      input.count += 1;
      return input.count < mode.rowLimit;
    });
    input.headers = Object.keys(input.rows[0] ?? {});
    return input;
  });
}

function loadTopicRelevance(id: string, url: string, mode: LoadMode) {
  return readFile(id, url, mode, async () => {
    const file = newIndexed<BatchPreFilterVerdict>(mode.rowLimit);
    await forEachLine(url, (line) => {
      const parsed = parseProviderLine(line);
      if (!parsed) return;
      const verdict = parseTopicRelevance(parsed.text);
      const flag = verdict.verdict === false ? GATED : 0;
      record(file, parsed.rowIndex, flag, verdict);
    });
    return file;
  });
}

function loadAssessment(id: string, url: string, mode: LoadMode) {
  return readFile(id, url, mode, async () => {
    const file = newIndexed<BatchAssessmentCell>(mode.rowLimit);
    await forEachLine(url, (line) => {
      const parsed = parseProviderLine(line);
      if (!parsed) return;
      const isValue = parsed.text !== null;
      const cell: BatchAssessmentCell = isValue
        ? { value: parseAssessmentText(parsed.text as string) }
        : { error: parsed.error ?? "empty output" };
      const flag = HAS_CELL | (isValue ? HAS_VALUE : 0);
      record(file, parsed.rowIndex, flag, cell);
    });
    return file;
  });
}

function loadErrors(id: string, url: string, mode: LoadMode) {
  return readFile(id, url, mode, async () => {
    const records: BatchErrorRecords = { rowErrors: new Map(), runErrors: [] };
    await forEachLine(url, (line) => addErrorRecord(records, line));
    return records;
  });
}

async function loadRunFiles(
  detail: AssessmentDetail,
  mode: LoadMode,
): Promise<RunFiles> {
  const id = detail.assessment_id;
  const { input, topic_relevance, assessment, errors } = detail.files ?? {};
  const readInput = !mode.skipInput && input && isJsonlUrl(input);
  const [inputFile, verdicts, cells, errorRecords] = await Promise.all([
    readInput ? loadInput(id, input, mode) : undefined,
    topic_relevance ? loadTopicRelevance(id, topic_relevance, mode) : undefined,
    assessment ? loadAssessment(id, assessment, mode) : undefined,
    errors ? loadErrors(id, errors, mode) : undefined,
  ]);
  return { input: inputFile, verdicts, cells, errors: errorRecords };
}

function runErrors(detail: AssessmentDetail, files: RunFiles): string[] {
  const fromFile = (files.errors?.runErrors ?? []).filter(
    (message) => message !== detail.error,
  );
  return detail.error ? [detail.error, ...fromFile] : fromFile;
}

function runStateOf(detail: AssessmentDetail, files: RunFiles): RunState {
  return {
    settled: TERMINAL_ASSESSMENT_STATUSES.has(normalizeStatus(detail.status)),
    error: runErrors(detail, files)[0] ?? null,
  };
}

const flagAt = (file: IndexedFile<unknown> | undefined, index: number) =>
  file?.flags[index] ?? 0;

// Why a finished, ungated row has no assessment when no file names a cause.
function missingOutputReason(
  index: number,
  files: RunFiles,
  run: RunState,
): string | null {
  if (!run.settled) return null;
  if (!files.cells) return run.error;
  return flagAt(files.cells, index) & HAS_CELL ? null : NO_OUTPUT_ROW_ERROR;
}

function buildRow(
  index: number,
  files: RunFiles,
  run: RunState,
  input: Record<string, unknown> | null,
): BatchResultRow {
  const verdict = files.verdicts?.kept.get(index);
  const cell = files.cells?.kept.get(index);
  const gated = verdict?.verdict === false;
  const assessment = !gated && cell && "value" in cell ? cell.value : null;
  const providerError = !gated && cell && "error" in cell ? cell.error : null;
  const rowError =
    providerError ??
    files.errors?.rowErrors.get(index) ??
    missingOutputReason(index, files, run);

  return {
    row_index: index,
    input,
    output: {
      assessment,
      pre_filter: verdict ? { topic_relevance: verdict } : null,
    },
    error: gated || assessment !== null ? null : rowError,
    settled: run.settled,
  };
}

function countRows(total: number, files: RunFiles, run: RunState): BatchCounts {
  const counts: BatchCounts = { assessed: 0, filtered: 0, errors: 0 };
  for (let index = 0; index < total; index++) {
    const cellFlag = flagAt(files.cells, index);
    if (flagAt(files.verdicts, index) & GATED) counts.filtered += 1;
    else if (cellFlag & HAS_VALUE) counts.assessed += 1;
    else if (
      cellFlag & HAS_CELL ||
      files.errors?.rowErrors.has(index) ||
      missingOutputReason(index, files, run)
    )
      counts.errors += 1;
  }
  return counts;
}

const totalRows = (detail: AssessmentDetail, files: RunFiles) =>
  Math.max(
    detail.total_items ?? 0,
    files.input?.count ?? 0,
    files.cells?.size ?? 0,
    files.verdicts?.size ?? 0,
  );

// The first rowLimit rows in full, with counts over every row.
export async function loadBatchResults(
  detail: AssessmentDetail,
  rowLimit: number,
): Promise<BatchResultsLoad> {
  const files = await loadRunFiles(detail, { rowLimit, cache: true });
  const run = runStateOf(detail, files);
  const total = totalRows(detail, files);
  const rows = Array.from({ length: Math.min(total, rowLimit) }, (_, index) =>
    buildRow(index, files, run, files.input?.rows[index] ?? null),
  );

  return {
    rows,
    totalRows: total,
    counts: countRows(total, files, run),
    inputHeaders: files.input?.headers ?? [],
    runErrors: runErrors(detail, files),
  };
}

function* outputRows(total: number, files: RunFiles, run: RunState) {
  for (let index = 0; index < total; index++) {
    yield buildRow(index, files, run, null);
  }
}

// Every row, one at a time: the input file is streamed rather than kept, so
// only the (smaller) output files are held while exporting.
export async function forEachBatchRow(
  detail: AssessmentDetail,
  onRow: (row: BatchResultRow) => void,
  onReady?: (outputRows: Iterable<BatchResultRow>) => void,
): Promise<number> {
  const files = await loadRunFiles(detail, {
    rowLimit: Infinity,
    cache: false,
    skipInput: true,
  });
  const run = runStateOf(detail, files);
  const total = totalRows(detail, files);
  onReady?.(outputRows(total, files, run));
  const inputUrl = detail.files?.input;
  let index = 0;
  if (inputUrl && isJsonlUrl(inputUrl)) {
    await forEachLine(inputUrl, (line) => {
      onRow(buildRow(index, files, run, parseInputRow(line)));
      index += 1;
    });
  }
  for (; index < total; index++) onRow(buildRow(index, files, run, null));
  return index;
}
