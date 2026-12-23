import { jsonResultsToTableData } from "@/app/lib/assessment/results";
import {
  buildColumnOrder,
  mergeSubmissionInputs,
} from "@/app/lib/assessment/inputJoin";
import { loadSubmissionInputs } from "@/app/lib/assessment/submissionInputs";
import type {
  AssessmentConfigRef,
  AssessmentDataSource,
  ResultsTarget,
  RunView,
  SubmissionInputs,
} from "@/app/lib/types/assessment";

const NO_INPUTS: SubmissionInputs = { headers: [], records: [] };

interface RunExtrasQuery {
  config: AssessmentConfigRef | null | undefined;
  submissionId: string | null | undefined;
  totalItems: number;
  hasInputFile: boolean;
}

// Output schema for column order, and for old uploads (no readable input
// file) the input columns from the submission preview. Both are cached.
export async function loadRunExtras(
  source: AssessmentDataSource,
  query: RunExtrasQuery,
): Promise<Pick<RunView, "outputSchema" | "inputs">> {
  const { config, submissionId } = query;
  const [outputSchema, inputs] = await Promise.all([
    config?.id
      ? source
          .getAssessorVersion(config.id, config.version)
          .then((version) => version.output_schema)
          .catch(() => null)
      : null,
    !query.hasInputFile && submissionId
      ? loadSubmissionInputs(source, submissionId, query.totalItems).catch(
          () => NO_INPUTS,
        )
      : NO_INPUTS,
  ]);
  return { outputSchema, inputs };
}

export async function loadRunView(
  source: AssessmentDataSource,
  target: ResultsTarget,
): Promise<RunView> {
  const payload = await source.getRunResults(target);
  const extras = await loadRunExtras(source, {
    config: payload.config,
    submissionId: payload.submission_id,
    totalItems: payload.total_items,
    hasInputFile: payload.inputHeaders.length > 0,
  });
  return { payload, ...extras };
}

export const runViewRows = (view: RunView) =>
  mergeSubmissionInputs(view.payload.rows, view.inputs);

export function runViewTable(
  view: RunView,
  preview: { rowLimit: number; cellCharLimit: number },
) {
  const { inputHeaders } = view.payload;
  return jsonResultsToTableData(runViewRows(view), {
    ...preview,
    columnOrder: buildColumnOrder(
      inputHeaders.length > 0 ? inputHeaders : view.inputs.headers,
      view.outputSchema,
    ),
  });
}
