import type {
  AssessmentCatalog,
  AssessorModelSelection,
  ConfigParamDefinition,
  WizardDraft,
} from "@/app/lib/types/assessment";
import type { ProviderType } from "@/app/lib/types/configs";
import type { ParamSchema, RawModelEntry } from "@/app/lib/types/models";

export const DEFAULT_ASSESSMENT_PROVIDER: ProviderType = "openai";
export const DEFAULT_ASSESSMENT_MODEL = "gpt-4o-mini";

export const ASSESSMENT_PROVIDERS: ProviderType[] = [
  "openai",
  "google-gcp",
  "google-aistudio",
  "anthropic",
];

function parameter(spec: ParamSchema): ConfigParamDefinition | undefined {
  if (!spec) return;
  if (spec.type === "enum" && Array.isArray(spec.options)) {
    // Some seeded models include the literal "null", which isn't a valid summary.
    const options = spec.options.filter(
      (value) => typeof value === "string" && value !== "null",
    );
    if (!options.length) return;
    return {
      ...spec,
      type: "enum",
      options,
      default: options.find((value) => value === spec.default) ?? options[0],
    };
  }
  if (
    (spec.type === "int" || spec.type === "float") &&
    typeof spec.default === "number"
  ) {
    return { ...spec, type: spec.type, default: spec.default };
  }
}

function controls(specs: RawModelEntry["config"] = {}) {
  const config: Record<string, ConfigParamDefinition> = {};
  for (const [key, spec] of Object.entries(specs)) {
    const definition = parameter(spec);
    if (definition) config[key] = definition;
  }
  return config;
}

function activeText(row: RawModelEntry, provider: ProviderType) {
  return (
    row.is_active !== false &&
    row.provider === provider &&
    row.model_name &&
    row.completion_type?.includes("text")
  );
}

export function assessmentCatalog(
  grouped: Record<string, RawModelEntry[]>,
): AssessmentCatalog {
  const catalog: AssessmentCatalog = {};
  for (const provider of [...ASSESSMENT_PROVIDERS, "google"] as const) {
    for (const row of grouped[provider] ?? []) {
      if (!activeText(row, provider)) continue;
      const models = (catalog[provider] ??= Object.create(null));
      models[row.model_name] = controls(row.config);
    }
  }
  return catalog;
}

// Older catalogs can publish Gemini text models under "google". Keep
// the API provider key so saved versions use the matching model config.
export function listedProviders(catalog: AssessmentCatalog): ProviderType[] {
  return ASSESSMENT_PROVIDERS.map((provider) =>
    provider === "google-aistudio" && !catalog[provider] && catalog.google
      ? "google"
      : provider,
  );
}

export function modelSelection(
  catalog: AssessmentCatalog,
  provider: ProviderType = listedProviders(catalog).find((p) => catalog[p]) ??
    DEFAULT_ASSESSMENT_PROVIDER,
  name = "",
): AssessorModelSelection {
  const models = catalog[provider] ?? {};
  const model =
    name ||
    (provider === DEFAULT_ASSESSMENT_PROVIDER &&
    models[DEFAULT_ASSESSMENT_MODEL]
      ? DEFAULT_ASSESSMENT_MODEL
      : (Object.keys(models)[0] ?? ""));
  return {
    provider,
    model,
    params: Object.fromEntries(
      Object.entries(models[model] ?? {}).map(([key, spec]) => [
        key,
        spec.default,
      ]),
    ),
  };
}

// A step without a chosen model falls back to the catalog's default.
export function withDefaultSelection(
  selection: AssessorModelSelection,
  catalog: AssessmentCatalog,
): AssessorModelSelection {
  return selection.model ? selection : modelSelection(catalog);
}

export function hasSelectedModels({ models, prefilterEnabled }: WizardDraft) {
  return Boolean(
    models.assessment.model && (!prefilterEnabled || models.prefilter.model),
  );
}
