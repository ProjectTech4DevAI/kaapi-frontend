import {
  downloadCsv,
  jsonResultsToTableData,
} from "@/app/lib/assessment/results";
import {
  buildColumnOrder,
  mergeSubmissionInputs,
} from "@/app/lib/assessment/inputJoin";
import { loadSubmissionInputs } from "@/app/lib/assessment/submissionInputs";
import type {
  AssessmentDataSource,
  AssessmentRun,
  SubmissionInputs,
} from "@/app/lib/types/assessment";

const NO_INPUTS: SubmissionInputs = { headers: [], records: [] };

async function outputSchemaOf(
  source: AssessmentDataSource,
  run: AssessmentRun,
): Promise<Record<string, unknown> | null> {
  if (!run.config?.id) return null;
  return source
    .getAssessorVersion(run.config.id, run.config.version)
    .then((version) => version.output_schema)
    .catch(() => null);
}

// Old uploads have no readable input file; their columns come from the
// submission preview instead, as on the results page.
async function fallbackInputs(
  source: AssessmentDataSource,
  run: AssessmentRun,
): Promise<SubmissionInputs> {
  if (!run.submission_id) return NO_INPUTS;
  return loadSubmissionInputs(source, run.submission_id, run.total_items).catch(
    () => NO_INPUTS,
  );
}

// Builds the run's results CSV in the browser: the run files are streamed
// and parsed client-side, then written out row by row.
export async function downloadRunCsv(
  source: AssessmentDataSource,
  run: AssessmentRun,
  fileName: string,
): Promise<number> {
  const [payload, outputSchema] = await Promise.all([
    source.getRunResults({
      assessment_id: run.assessment_id,
      method: run.method,
    }),
    outputSchemaOf(source, run),
  ]);
  if (payload.rows.length === 0) return 0;

  const inputs =
    payload.inputHeaders.length > 0
      ? NO_INPUTS
      : await fallbackInputs(source, run);
  const rows = mergeSubmissionInputs(payload.rows, inputs);
  const table = jsonResultsToTableData(rows, {
    columnOrder: buildColumnOrder(
      payload.inputHeaders.length > 0 ? payload.inputHeaders : inputs.headers,
      outputSchema,
    ),
  });

  downloadCsv(fileName, [table.headers, ...table.rows]);
  return table.rows.length;
}
