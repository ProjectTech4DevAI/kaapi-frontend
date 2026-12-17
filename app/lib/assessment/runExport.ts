import { isJsonlUrl } from "@/app/lib/assessment/batchFiles";
import { ASSESSMENT_OUTPUT_KEY_PREFIX } from "@/app/lib/assessment/constants";
import {
  buildColumnOrder,
  mergeSubmissionInputs,
} from "@/app/lib/assessment/inputJoin";
import {
  csvBlob,
  csvLine,
  downloadBlob,
  hasCellValue,
  tableCell,
  tableColumns,
} from "@/app/lib/assessment/results";
import { loadRunExtras } from "@/app/lib/assessment/runView";
import type {
  AssessmentDataSource,
  ResultsTarget,
  RunView,
} from "@/app/lib/types/assessment";

const ROWS_PER_PART = 500;

// Collects CSV lines into Blob parts of a few hundred rows, so the file is
// never one big string and finished parts can be paged out by the browser.
function createCsvWriter() {
  const parts: BlobPart[] = [];
  let lines: string[] = [];
  return {
    write(row: string[]) {
      lines.push(csvLine(row));
      if (lines.length < ROWS_PER_PART) return;
      parts.push(new Blob(lines));
      lines = [];
    },
    finish: () => csvBlob([...parts, new Blob(lines)]),
  };
}

// Output keys flattened without inputs; flattenBatchRow prefixes a key that
// clashes with an input column, so mirror that here.
function headerFor(
  outputKeys: Set<string>,
  inputKeys: string[],
  extras: Pick<RunView, "outputSchema" | "inputs">,
): string[] {
  const inputs = new Set(inputKeys);
  const outputs = [...outputKeys].map((key) =>
    inputs.has(key) ? `${ASSESSMENT_OUTPUT_KEY_PREFIX}${key}` : key,
  );
  return tableColumns(
    [...new Set([...inputKeys, ...outputs])],
    buildColumnOrder(inputKeys, extras.outputSchema),
  );
}

// Streams every row of the run into a CSV download without keeping the rows.
export async function downloadRunCsv(
  source: AssessmentDataSource,
  target: ResultsTarget,
  fileName: string,
): Promise<number> {
  const writer = createCsvWriter();
  const outputKeys = new Set<string>();
  let extras: Pick<RunView, "outputSchema" | "inputs"> | null = null;
  let header: string[] | null = null;
  let count = 0;

  await source.forEachRunRow(target.assessment_id, {
    onDetail: async (detail) => {
      const input = detail.files?.input;
      extras = await loadRunExtras(source, {
        config: detail.config,
        submissionId: detail.submission_id,
        totalItems: detail.total_items ?? 0,
        hasInputFile: Boolean(input && isJsonlUrl(input)),
      });
    },
    onOutputs: (rows) => {
      for (const row of rows) {
        for (const [key, value] of Object.entries(row)) {
          if (hasCellValue(value)) outputKeys.add(key);
        }
      }
    },
    onRow: (row, input) => {
      const loaded = extras ?? {
        outputSchema: null,
        inputs: { headers: [], records: [] },
      };
      const full = mergeSubmissionInputs([row], loaded.inputs)[0];
      if (!header) {
        const inputKeys = input ? Object.keys(input) : loaded.inputs.headers;
        header = headerFor(outputKeys, inputKeys, loaded);
        writer.write(header);
      }
      writer.write(header.map((key) => tableCell(full[key])));
      count += 1;
    },
  });

  if (count > 0) downloadBlob(fileName, writer.finish());
  return count;
}
