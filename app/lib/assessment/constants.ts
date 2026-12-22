import type {
  HomeSort,
  PostProcessingConfig,
  PostProcessingFilterRule,
  ResultTone,
  SchemaPropertyType,
  Step,
} from "@/app/lib/types/assessment";

export const ASSESSMENT_TAG = "ASSESSMENT" as const;
export const ASSESSMENT_FEATURE_FLAG = ASSESSMENT_TAG;

export const ASSESSORS_PER_PAGE = 8;
export const ASSESSOR_VERSION_CHIP_COUNT = 2;
export const ASSESSOR_SUMMARY_PAGE_LIMIT = 100;
export const RUNS_PER_PAGE = 4;

export const HOME_SORT_OPTIONS: { value: HomeSort; label: string }[] = [
  { value: "newest", label: "Newest first" },
  { value: "oldest", label: "Oldest first" },
  { value: "updated", label: "Recently updated" },
  { value: "name-asc", label: "Name A–Z" },
  { value: "name-desc", label: "Name Z–A" },
];

export const ASSESSMENT_BATCH_ENDPOINT = "/api/assessment/batch";
export const ASSESSMENT_FILES_ENDPOINT = "/api/assessment/files";
// The backend rejects a larger batch list page with 422.
export const RUNS_PAGE_LIMIT = 50;
export const TERMINAL_ASSESSMENT_STATUSES: ReadonlySet<string> = new Set([
  "completed",
  "completed_with_errors",
  "failed",
  "prefilter_failed",
]);

export const RUN_PREVIEW_ROW_LIMIT = 10;
export const RUN_STREAM_MAX_IDS = 50;
export const RUN_REFRESH_RETRY_DELAYS_MS = [2_000, 5_000, 15_000];
export const RUN_FALLBACK_REFRESH_MS = 3 * 60_000;

export const RESULT_SCORE_SUFFIX = "_score";
export const RESULT_REASON_SUFFIX = "_reason";
export const PREFILTER_DECISION_KEY = "prefilter_decision";
export const PREFILTER_REASONING_KEY = "prefilter_reasoning";
export const ROW_ERROR_KEY = "error";
export const NO_OUTPUT_ROW_ERROR = "The model returned no output for this row.";
export const SCORE_OBJECT_KEYS = ["score", "value", "rating"] as const;
export const REASON_OBJECT_KEYS = ["reason", "reasoning", "rationale"] as const;
export const ASSESSMENT_OUTPUT_KEY_PREFIX = "assessment_";
export const MAX_OUTPUT_FLATTEN_DEPTH = 2;
export const SPREADSHEET_STATE_STORAGE_PREFIX = "kaapi_sheet_state_";
export const SPREADSHEET_STATE_SCHEMA_VERSION = 1;
export const SPREADSHEET_STATE_DEBOUNCE_MS = 800;
export const SPREADSHEET_PREVIEW_ROW_LIMIT = 1000;
export const SPREADSHEET_PREVIEW_CELL_CHAR_LIMIT = 1000;

export const CACHE_TTL_MS = {
  finishedRun: 30 * 60_000,
  activeRun: 20_000,
  runList: 15_000,
  list: 60_000,
  versionDetail: Infinity,
} as const;

export const MAX_DATASET_FILE_BYTES = 5 * 1024 * 1024;
export const DATASET_SAMPLE_ROW_LIMIT = 10;

export const ACTIVE_ASSESSMENT_STATUSES: ReadonlySet<string> = new Set([
  "pending",
  "prefilter_processing",
  "l2_processing",
  "processing",
  "in_progress",
]);
export const FAILED_ASSESSMENT_STATUSES: ReadonlySet<string> = new Set([
  "failed",
  "prefilter_failed",
  "completed_with_errors",
]);
export const RETRYABLE_ASSESSMENT_STATUSES: ReadonlySet<string> = new Set([
  "failed",
  "prefilter_failed",
  "completed_with_errors",
]);
export const COMPLETED_ASSESSMENT_STATUSES: ReadonlySet<string> = new Set([
  "completed",
]);

// Always offered in the runs status filter, even before a run has that status.
export const RUN_STATUS_FILTERS = [
  "PENDING",
  "PROCESSING",
  "COMPLETED",
  "COMPLETED_WITH_ERRORS",
  "FAILED",
] as const;

export const STAGE_LABELS: Record<string, string> = {
  topic_relevance: "Pre-filter",
  assessment: "Assessment",
};

export const STATUS_BADGE_CLASSES: Record<ResultTone, string> = {
  default: "bg-status-default-bg text-status-default-text",
  warning: "bg-status-warning-bg text-status-warning-text",
  success: "bg-status-success-bg text-status-success-text",
  error: "bg-status-error-bg text-status-error-text",
};

export const ASSESSMENT_WIZARD_STEPS: Step[] = [
  { id: 1, label: "Submission" },
  { id: 2, label: "Pre-filter (opt.)" },
  { id: 3, label: "Assessment" },
  { id: 4, label: "Run assessment" },
];

const SCHEMA_TYPE_LABELS: Record<SchemaPropertyType, string> = {
  string: "Text",
  number: "Number",
  boolean: "Yes / No",
  integer: "Whole number",
  enum: "Choice",
  object: "Group",
};

export const SCHEMA_TYPE_OPTIONS: Array<{
  value: SchemaPropertyType;
  label: string;
}> = (["string", "number", "boolean"] as const).map((value) => ({
  value,
  label: SCHEMA_TYPE_LABELS[value],
}));

// Types outside the picker (e.g. from a saved or pasted JSON schema) stay
// selectable on the field that already uses them.
export function schemaTypeOptionsFor(current: SchemaPropertyType) {
  return SCHEMA_TYPE_OPTIONS.some((option) => option.value === current)
    ? SCHEMA_TYPE_OPTIONS
    : [
        ...SCHEMA_TYPE_OPTIONS,
        { value: current, label: SCHEMA_TYPE_LABELS[current] },
      ];
}

export const SUBMISSION_FORM_PANEL_CLASSES =
  "w-[40%] min-w-[360px] max-w-[500px]";
export const ALLOWED_DATASET_EXTENSIONS = [".csv", ".xlsx", ".xls"] as const;

export const JSON_TOKEN_CLASSES = {
  key: "text-[#0550ae]",
  string: "text-[#116329]",
  number: "text-[#953800]",
  boolean: "text-[#8250df]",
  null: "text-[#8250df]",
  punct: "text-[#6e7781]",
};

export const JSON_EDITOR_FONT_CLASSES =
  "font-mono text-[13px] leading-[1.7] [tab-size:2]";

export const POST_PROCESSING_FILTER_OPS: {
  value: PostProcessingFilterRule["op"];
  label: string;
}[] = [
  { value: "eq", label: "=" },
  { value: "ne", label: "≠" },
  { value: "gt", label: ">" },
  { value: "lt", label: "<" },
  { value: "gte", label: "≥" },
  { value: "lte", label: "≤" },
  { value: "contains", label: "contains" },
  { value: "not_contains", label: "not contains" },
  { value: "is_empty", label: "is empty" },
  { value: "is_not_empty", label: "is not empty" },
];

export const POST_PROCESSING_NO_VALUE_OPS = new Set<
  PostProcessingFilterRule["op"]
>(["is_empty", "is_not_empty"]);

export function emptyPostProcessingConfig(): PostProcessingConfig {
  return { computed_columns: [], sort: [], filter: [] };
}

export const UNIVER_MUTATION_TYPE = 2;
