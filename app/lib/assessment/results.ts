import type {
  BatchCounts,
  ResultTone,
  RunProgress,
  SpreadsheetCellEntry,
  SpreadsheetSnapshot,
  SpreadsheetStateEnvelope,
  StageProgress,
  StageProgressInput,
  StageProgressStatus,
} from "@/app/lib/types/assessment";
import {
  ACTIVE_ASSESSMENT_STATUSES,
  COMPLETED_ASSESSMENT_STATUSES,
  FAILED_ASSESSMENT_STATUSES,
  RETRYABLE_ASSESSMENT_STATUSES,
  ROW_ERROR_KEY,
  SPREADSHEET_STATE_SCHEMA_VERSION,
  SPREADSHEET_STATE_STORAGE_PREFIX,
  STAGE_LABELS,
} from "@/app/lib/assessment/constants";

export function getStageProgress(run: StageProgressInput): StageProgress[] {
  const stages = run.pipeline?.stages ?? [];
  if (stages.length === 0 || !run.stage) return [];

  if (run.stage === "FAILED") return [];
  if (run.stage === "COMPLETED") {
    return stages.map((s) => ({
      stage: s.stage,
      label: STAGE_LABELS[s.stage] ?? s.stage,
      status: "completed" as const,
    }));
  }

  const currentIndex = stages.findIndex((s) => s.stage === run.stage);
  return stages.map((s, i) => {
    let status: StageProgressStatus;
    if (i < currentIndex) {
      status = "completed";
    } else if (i > currentIndex) {
      status = "pending";
    } else if (run.stage_status === "COMPLETED") {
      status = "completed";
    } else if (run.stage_status === "FAILED") {
      status = "failed";
    } else {
      status = "processing";
    }
    return { stage: s.stage, label: STAGE_LABELS[s.stage] ?? s.stage, status };
  });
}

export function normalizeStatus(status: string): string {
  return (status ?? "").trim().toLowerCase();
}

export function isActiveStatus(status: string): boolean {
  return ACTIVE_ASSESSMENT_STATUSES.has(normalizeStatus(status));
}

export function isFailedStatus(status: string): boolean {
  return FAILED_ASSESSMENT_STATUSES.has(normalizeStatus(status));
}

export function isRetryableStatus(status: string): boolean {
  return RETRYABLE_ASSESSMENT_STATUSES.has(normalizeStatus(status));
}

export function isCompletedStatus(status: string): boolean {
  return COMPLETED_ASSESSMENT_STATUSES.has(normalizeStatus(status));
}

export function getResultTone(status: string): ResultTone {
  const value = normalizeStatus(status);
  if (isCompletedStatus(value)) return "success";
  if (value === "failed" || value === "prefilter_failed") return "error";
  if (isActiveStatus(value) || value === "completed_with_errors") {
    return "warning";
  }
  return "default";
}

export function formatStatusLabel(status: string): string {
  return normalizeStatus(status).replace(/_/g, " ");
}

export function getAsyncErrorMessage(action: string, error: unknown): string {
  return `${action}: ${error instanceof Error ? error.message : "Unknown error"}`;
}

export function spreadsheetStorageKey(runId: string): string {
  return `${SPREADSHEET_STATE_STORAGE_PREFIX}${runId}`;
}

export function loadSpreadsheetState(runId: string): object | null {
  try {
    const raw = localStorage.getItem(spreadsheetStorageKey(runId));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<SpreadsheetStateEnvelope>;
    if (parsed?.v !== SPREADSHEET_STATE_SCHEMA_VERSION || !parsed.data) {
      localStorage.removeItem(spreadsheetStorageKey(runId));
      return null;
    }
    return parsed.data;
  } catch {
    return null;
  }
}

function evictOldestSpreadsheetStates(keep: number): void {
  const entries: Array<{ key: string; ts: number }> = [];
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    if (!key?.startsWith(SPREADSHEET_STATE_STORAGE_PREFIX)) continue;
    try {
      const raw = localStorage.getItem(key);
      if (!raw) continue;
      const parsed = JSON.parse(raw) as Partial<SpreadsheetStateEnvelope>;
      entries.push({ key, ts: parsed?.ts ?? 0 });
    } catch {
      entries.push({ key, ts: 0 });
    }
  }
  entries.sort((a, b) => a.ts - b.ts);
  const toDrop = Math.max(0, entries.length - keep);
  for (let i = 0; i < toDrop; i++) {
    localStorage.removeItem(entries[i].key);
  }
}

// Returns false when the browser has no room left to keep the edits.
export function persistSpreadsheetState(runId: string, data: object): boolean {
  const envelope: SpreadsheetStateEnvelope = {
    v: SPREADSHEET_STATE_SCHEMA_VERSION,
    ts: Date.now(),
    data,
  };
  const key = spreadsheetStorageKey(runId);
  const payload = JSON.stringify(envelope);
  try {
    localStorage.setItem(key, payload);
    return true;
  } catch (err) {
    const isQuota =
      err instanceof DOMException &&
      (err.name === "QuotaExceededError" ||
        err.name === "NS_ERROR_DOM_QUOTA_REACHED");
    if (!isQuota) return false;
    try {
      localStorage.removeItem(key);
      evictOldestSpreadsheetStates(5);
      localStorage.setItem(key, payload);
      return true;
    } catch {
      return false;
    }
  }
}

export function buildSpreadsheetWorkbookData(
  headers: string[],
  rows: string[][],
) {
  const cellData: Record<number, Record<number, SpreadsheetCellEntry>> = {};

  cellData[0] = {};
  headers.forEach((h, col) => {
    cellData[0][col] = {
      v: h,
      t: 1,
      s: { bl: 1, bg: { rgb: "#EFF6FF" }, cl: { rgb: "#1E40AF" } },
    };
  });

  rows.forEach((row, rowIdx) => {
    cellData[rowIdx + 1] = {};
    row.forEach((cell, col) => {
      const numVal = Number(cell);
      const isNum = cell.trim() !== "" && !isNaN(numVal) && isFinite(numVal);
      cellData[rowIdx + 1][col] = isNum
        ? { v: numVal, t: 2 }
        : { v: cell, t: 1 };
    });
  });

  return {
    id: "assessment-results",
    locale: "enUS",
    name: "Assessment Results",
    appVersion: "0.5.0",
    sheets: {
      sheet1: {
        id: "sheet1",
        name: "Results",
        cellData,
        rowCount: Math.max(rows.length + 1, 100),
        columnCount: Math.max(headers.length, 26),
      },
    },
    styles: {},
  };
}

export function spreadsheetSnapshotToRows(snapshot: object): string[][] {
  const snap = snapshot as SpreadsheetSnapshot;
  const sheets = snap.sheets ?? {};
  const sheetId = snap.sheetOrder?.[0] ?? Object.keys(sheets)[0];
  const cellData = (sheetId && sheets[sheetId]?.cellData) || {};

  let maxRow = -1;
  let maxCol = -1;
  for (const rKey of Object.keys(cellData)) {
    maxRow = Math.max(maxRow, Number(rKey));
    for (const cKey of Object.keys(cellData[rKey])) {
      maxCol = Math.max(maxCol, Number(cKey));
    }
  }
  if (maxRow < 0) return [];

  const matrix: string[][] = [];
  for (let r = 0; r <= maxRow; r++) {
    const row: string[] = [];
    for (let c = 0; c <= maxCol; c++) {
      const v = cellData[r]?.[c]?.v;
      row.push(v == null ? "" : String(v));
    }
    matrix.push(row);
  }
  return matrix;
}

export function savedSnapshotMatchesHeaders(
  snapshot: object,
  headers: string[],
): boolean {
  const savedHeaders = spreadsheetSnapshotToRows(snapshot)[0] ?? [];
  if (savedHeaders.length < headers.length) return false;
  return headers.every((h, i) => savedHeaders[i] === h);
}

const BOM_UTF8 = "\uFEFF";
const CSV_LINE_END = "\r\n";

const csvCell = (cell: string) =>
  /[",\n\r]/.test(cell) ? `"${cell.replace(/"/g, '""')}"` : cell;

export const csvLine = (row: string[]) =>
  row.map(csvCell).join(",") + CSV_LINE_END;

export function csvBlob(parts: BlobPart[]): Blob {
  return new Blob([BOM_UTF8, ...parts], { type: "text/csv;charset=utf-8;" });
}

export function downloadBlob(fileName: string, blob: Blob): void {
  if (typeof document === "undefined") return;
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `${fileName || "results"}.csv`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 0);
}

// Each row is its own Blob part, so a large run is never joined into one string.
export function downloadCsv(fileName: string, matrix: string[][]): void {
  downloadBlob(fileName, csvBlob(matrix.map(csvLine)));
}

function orderKeys(keys: string[], order?: string[]): string[] {
  if (!order || order.length === 0) return keys;
  const present = new Set(keys);
  const ranked = order.filter((key) => present.has(key));
  const seen = new Set(ranked);
  return [...ranked, ...keys.filter((key) => !seen.has(key))];
}

// First, so a failed row's reason is visible without scrolling past the inputs.
const withErrorFirst = (keys: string[]): string[] =>
  keys.includes(ROW_ERROR_KEY)
    ? [ROW_ERROR_KEY, ...keys.filter((key) => key !== ROW_ERROR_KEY)]
    : keys;

const HIDDEN_FIELDS: ReadonlySet<string> = new Set([
  "assessment_id",
  "dataset_id",
  "dataset_name",
  "run_id",
  "run_name",
  "run_status",
  "config_id",
  "config_version",
  "response_id",
  "input_tokens",
  "output_tokens",
  "total_tokens",
  "updated_at",
  "result_status",
  "row_id",
  "row_index",
  "experiment_name",
]);

export function tableColumns(keys: string[], columnOrder?: string[]): string[] {
  return withErrorFirst(orderKeys(keys, columnOrder)).filter(
    (key) => !HIDDEN_FIELDS.has(key),
  );
}

export function tableCell(value: unknown, charLimit?: number): string {
  if (value == null) return "";
  const text =
    typeof value === "object" ? JSON.stringify(value) : String(value);
  return charLimit && text.length > charLimit
    ? `${text.slice(0, charLimit)}…`
    : text;
}

export const hasCellValue = (value: unknown) =>
  value != null && String(value).trim() !== "";

export function jsonResultsToTableData(
  results: Record<string, unknown>[],
  opts?: {
    rowLimit?: number;
    cellCharLimit?: number;
    columnOrder?: string[];
  },
): { headers: string[]; rows: string[][] } {
  if (results.length === 0) return { headers: [], rows: [] };

  const keys = Array.from(new Set(results.flatMap((r) => Object.keys(r))));
  const headers = tableColumns(keys, opts?.columnOrder).filter((key) =>
    results.some((r) => hasCellValue(r[key])),
  );
  const limited =
    opts?.rowLimit != null ? results.slice(0, opts.rowLimit) : results;
  const rows = limited.map((r) =>
    headers.map((key) => tableCell(r[key], opts?.cellCharLimit)),
  );
  return { headers, rows };
}

export function runProgressLabel(
  progress: RunProgress | null,
  counts: BatchCounts | null,
  isPolling: boolean,
): string {
  const parts: string[] = [];
  if (isPolling && progress?.stage) {
    const label = STAGE_LABELS[progress.stage] ?? progress.stage;
    const state = (progress.stageStatus ?? "processing").toLowerCase();
    parts.push(`${label} ${state}…`);
  }
  if (counts) {
    if (counts.assessed) parts.push(`${counts.assessed} assessed`);
    if (counts.filtered) parts.push(`${counts.filtered} filtered`);
    if (counts.errors) parts.push(`${counts.errors} errors`);
  }
  if (progress?.error) parts.push(progress.error);
  return parts.join(" · ");
}
