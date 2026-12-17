import {
  fieldTypesFromAttachments,
  fromWireTemplate,
  templatePlaceholders,
  toWireTemplate,
} from "@/app/lib/assessment/promptTokens";
import { DEFAULT_ASSESSMENT_PROVIDER } from "@/app/lib/data/assessmentModels";
import { fromJsonSchema } from "@/app/lib/utils/outputSchema";
import { schemaToJsonSchema } from "@/app/lib/utils/assessment";
import type {
  AssessorModelSelection,
  AssessorVersionDetail,
  PromptZones,
  SaveAssessorVersionInput,
  WizardDraft,
} from "@/app/lib/types/assessment";

const EMPTY_ZONES: PromptZones = { instructions: "", submission: "" };
function defaultModel(): AssessorModelSelection {
  return { provider: DEFAULT_ASSESSMENT_PROVIDER, model: "", params: {} };
}

export function emptyDraft(): WizardDraft {
  return {
    prefilterEnabled: false,
    prefilter: EMPTY_ZONES,
    assessment: EMPTY_ZONES,
    fieldTypes: {},
    fieldStrict: {},
    outputSchema: [],
    models: { prefilter: defaultModel(), assessment: defaultModel() },
  };
}

export function draftFromVersion(detail: AssessorVersionDetail): WizardDraft {
  const relevance = detail.prefilter_config?.topic_relevance;
  const fieldTypes = fieldTypesFromAttachments(detail.attachments);

  return {
    prefilterEnabled: Boolean(relevance),
    prefilter: {
      instructions: relevance?.prompt ?? "",
      submission: fromWireTemplate(
        relevance?.submission ??
          [
            ...(relevance?.columns ?? []),
            ...(relevance?.attachment_columns ?? []),
          ]
            .map((column) => `${column}: {${column}}`)
            .join("\n"),
        detail.attachments,
      ),
    },
    assessment: {
      instructions: detail.system_instruction,
      submission: fromWireTemplate(detail.prompt_template, detail.attachments),
    },
    fieldTypes,
    fieldStrict: Object.fromEntries(
      detail.strict_columns.map((column) => [column, true]),
    ),
    outputSchema: detail.output_schema
      ? fromJsonSchema(detail.output_schema)
      : [],
    models: {
      assessment: {
        provider: detail.provider,
        model: detail.model,
        params: detail.params,
      },
      prefilter: detail.prefilter_model ?? defaultModel(),
    },
  };
}

export function normalizeWhitespace(value: string): string {
  return value.replace(/\s+/g, " ").trim();
}

export function strictColumns(fieldStrict: Record<string, boolean>): string[] {
  return Object.keys(fieldStrict)
    .filter((name) => fieldStrict[name])
    .sort();
}

export function serializeDraft(draft: WizardDraft): string {
  return JSON.stringify({
    prefilterEnabled: draft.prefilterEnabled,
    prefilter: draft.prefilterEnabled ? draft.prefilter : null,
    assessment: draft.assessment,
    fieldTypes: Object.entries(draft.fieldTypes)
      .filter(([, type]) => type !== "text")
      .sort(),
    strict: strictColumns(draft.fieldStrict),
    schema: schemaToJsonSchema(draft.outputSchema),
    assessmentModel: draft.models.assessment,
    prefilterModel: draft.prefilterEnabled ? draft.models.prefilter : null,
  });
}

export function hasAssessmentContent(draft: WizardDraft): boolean {
  return Boolean(
    normalizeWhitespace(draft.assessment.instructions) ||
    normalizeWhitespace(draft.assessment.submission),
  );
}

export function draftToVersionInput(params: {
  draft: WizardDraft;
  submissionId: string;
  submissionColumns: string[];
  configId: string | null;
  name: string;
  commitMessage: string;
}): SaveAssessorVersionInput {
  const {
    draft,
    submissionId,
    submissionColumns,
    configId,
    name,
    commitMessage,
  } = params;
  const { template, attachments } = toWireTemplate(
    draft.assessment.submission,
    draft.fieldTypes,
  );
  const prefilter = toWireTemplate(
    draft.prefilter.submission,
    draft.fieldTypes,
  );

  return {
    config_id: configId,
    name,
    input_columns: submissionColumns,
    commit_message: commitMessage || null,
    provider: draft.models.assessment.provider,
    model: draft.models.assessment.model,
    params: draft.models.assessment.params,
    submission_id: submissionId || null,
    system_instruction: draft.assessment.instructions,
    prompt_template: template,
    attachments: draft.prefilterEnabled
      ? [
          ...attachments,
          ...prefilter.attachments.filter(
            (item) =>
              !attachments.some((other) => other.column === item.column),
          ),
        ]
      : attachments,
    strict_columns: strictColumns(draft.fieldStrict),
    prefilter_config: draft.prefilterEnabled
      ? {
          topic_relevance: {
            submission: prefilter.template,
            columns: templatePlaceholders(prefilter.template).filter(
              (name) =>
                !prefilter.attachments.some((item) => item.column === name),
            ),
            attachment_columns: prefilter.attachments.map(
              (item) => item.column,
            ),
            prompt: draft.prefilter.instructions,
          },
        }
      : null,
    prefilter_model: draft.prefilterEnabled ? draft.models.prefilter : null,
    output_schema: schemaToJsonSchema(draft.outputSchema) as Record<
      string,
      unknown
    > | null,
  };
}

export function versionDetailFrom(
  input: SaveAssessorVersionInput,
  configId: string,
  version: number,
): AssessorVersionDetail {
  return {
    config_id: configId,
    version,
    commit_message: input.commit_message,
    provider: input.provider,
    model: input.model,
    params: input.params,
    submission_id: input.submission_id,
    system_instruction: input.system_instruction,
    prompt_template: input.prompt_template,
    attachments: input.attachments,
    strict_columns: input.strict_columns,
    prefilter_config: input.prefilter_config,
    prefilter_model: input.prefilter_model,
    output_schema: input.output_schema,
  };
}
