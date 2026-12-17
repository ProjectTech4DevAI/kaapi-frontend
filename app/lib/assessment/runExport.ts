import { isJsonlUrl } from "@/app/lib/assessment/batchFiles";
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
    finish: (header: string[]) =>
      csvBlob([csvLine(header), ...parts, new Blob(lines)]),
  };
}

// A column first seen in a later row is appended; earlier rows just end
// before it, which spreadsheets read as empty cells.
function addNewColumns(header: string[], row: Record<string, unknown>): void {
  const known = new Set(header);
  const added = Object.keys(row).filter(
    (key) => !known.has(key) && hasCellValue(row[key]),
  );
  header.push(...tableColumns(added));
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
        header = tableColumns(
          [...new Set([...inputKeys, ...outputKeys])],
          buildColumnOrder(inputKeys, loaded.outputSchema),
        );
      }
      addNewColumns(header, full);
      const columns = header;
      writer.write(columns.map((key) => tableCell(full[key])));
      count += 1;
    },
  });

  if (header && count > 0) downloadBlob(fileName, writer.finish(header));
  return count;
}
