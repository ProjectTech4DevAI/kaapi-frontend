import { isPlainObject } from "@/app/lib/utils";
import type {
  BatchErrorRecords,
  BatchPreFilterVerdict,
  ProviderLine,
} from "@/app/lib/types/assessment";

// Parsers for the raw JSONL run files. Mirrors the backend's
// app/services/assessment/api/batch.py::parse_one.

type Outcome = Pick<ProviderLine, "text" | "error">;

const ROW_ID = /^row_(\d+)$/;
const TAGGED_JSON_ERROR = /^(\[[^\]]+\]\s*)?(\{[\s\S]*\})$/;
const EMPTY_OUTPUT = "empty output";
const RUN_ERROR_TYPES = new Set([
  "execution_error",
  "provider_error_file",
  "provider_error_file_unavailable",
]);

const asArray = (value: unknown): unknown[] =>
  Array.isArray(value) ? value : [];

const textOf = (value: unknown): string =>
  isPlainObject(value) && typeof value.text === "string" ? value.text : "";

function parseJson(raw: string): unknown {
  try {
    return JSON.parse(raw);
  } catch {
    return undefined;
  }
}

// '[VERTEX] {"code":3,"message":"Cannot fetch…"}' reads as '[VERTEX] Cannot fetch…'.
function readableError(message: string): string {
  const match = TAGGED_JSON_ERROR.exec(message.trim());
  const inner = match ? parseJson(match[2]) : undefined;
  if (!match || !isPlainObject(inner) || typeof inner.message !== "string")
    return message;
  return `${match[1] ?? ""}${inner.message}`;
}

function messageOf(value: unknown): string | null {
  if (typeof value === "string")
    return value.trim() ? readableError(value) : null;
  if (!isPlainObject(value)) return null;
  return typeof value.message === "string" && value.message.trim()
    ? value.message
    : JSON.stringify(value);
}

function rowIndexOf(line: Record<string, unknown>): number | null {
  const id = line.custom_id ?? line.key;
  const match = typeof id === "string" ? ROW_ID.exec(id) : null;
  return match ? Number(match[1]) : null;
}

function openAiOutcome(
  response: Record<string, unknown>,
  body: Record<string, unknown>,
): Outcome {
  const status =
    typeof response.status_code === "number" ? response.status_code : 200;
  const bodyError = messageOf(body.error);
  if (status >= 400)
    return { text: null, error: bodyError ?? `HTTP ${status}` };

  const text =
    typeof body.output_text === "string" && body.output_text
      ? body.output_text
      : asArray(body.output)
          .flatMap((item) => (isPlainObject(item) ? asArray(item.content) : []))
          .filter((part) => isPlainObject(part) && part.type === "output_text")
          .map(textOf)
          .join("");
  return { text, error: text ? null : bodyError };
}

function anthropicText(response: Record<string, unknown>): string {
  return asArray(response.content)
    .filter((block) => isPlainObject(block) && block.type === "text")
    .map(textOf)
    .join("");
}

function geminiText(response: Record<string, unknown>): string {
  return asArray(response.candidates)
    .flatMap((candidate) =>
      isPlainObject(candidate) && isPlainObject(candidate.content)
        ? asArray(candidate.content.parts)
        : [],
    )
    .map(textOf)
    .join("");
}

function responseOutcome(response: Record<string, unknown>): Outcome {
  if (isPlainObject(response.body))
    return openAiOutcome(response, response.body);
  if (Array.isArray(response.content))
    return { text: anthropicText(response), error: null };
  if (Array.isArray(response.candidates))
    return { text: geminiText(response), error: null };
  return { text: "", error: null };
}

function providerOutcome(line: Record<string, unknown>): Outcome {
  if (line.error || line.error_raw) {
    const error = messageOf(line.error) ?? messageOf(line.error_raw);
    return { text: null, error: error ?? "provider error" };
  }
  if (!isPlainObject(line.response)) return { text: null, error: EMPTY_OUTPUT };

  const outcome = responseOutcome(line.response);
  if (outcome.error) return { text: null, error: outcome.error };
  return outcome.text
    ? { text: outcome.text, error: null }
    : { text: null, error: EMPTY_OUTPUT };
}

export function parseProviderLine(raw: string): ProviderLine | null {
  const line = parseJson(raw);
  if (!isPlainObject(line)) return null;
  const rowIndex = rowIndexOf(line);
  return rowIndex === null ? null : { rowIndex, ...providerOutcome(line) };
}

export function parseAssessmentText(
  text: string,
): Record<string, unknown> | string {
  const parsed = parseJson(text);
  return isPlainObject(parsed) ? parsed : text;
}

// Fail open: an unreadable verdict must never gate a submission.
export function parseTopicRelevance(
  text: string | null,
): BatchPreFilterVerdict {
  const parsed = text ? parseJson(text) : undefined;
  if (!isPlainObject(parsed) || typeof parsed.verdict !== "boolean") {
    return { verdict: true, reasoning: "" };
  }
  return {
    verdict: parsed.verdict,
    reasoning: typeof parsed.reasoning === "string" ? parsed.reasoning : "",
  };
}

export function parseInputRow(raw: string): Record<string, unknown> {
  const parsed = parseJson(raw);
  return isPlainObject(parsed) ? parsed : {};
}

export function addErrorRecord(records: BatchErrorRecords, raw: string): void {
  const record = parseJson(raw);
  if (!isPlainObject(record)) return;

  const message = messageOf(record.error) ?? "error";
  if (record.type === "row_error") {
    const index = Number(record.row_index);
    if (Number.isInteger(index) && index >= 0 && !records.rowErrors.has(index))
      records.rowErrors.set(index, message);
  } else if (RUN_ERROR_TYPES.has(String(record.type))) {
    records.runErrors.push(message);
  }
}

// Older uploads keep their original .csv/.xlsx as `input`, which is not parsed.
export function isJsonlUrl(url: string): boolean {
  const path = urlPath(url).toLowerCase();
  return path.endsWith(".jsonl") || path.endsWith(".ndjson");
}

export function urlPath(url: string): string {
  try {
    return new URL(url).pathname;
  } catch {
    return url.split("?")[0];
  }
}
