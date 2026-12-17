import { ASSESSOR_SUMMARY_PAGE_LIMIT } from "@/app/lib/assessment/constants";
import type {
  AssessmentDataSource,
  AssessmentRun,
  AssessorSummary,
  HomeSort,
} from "@/app/lib/types/assessment";

const names = new Intl.Collator(undefined, {
  sensitivity: "base",
  numeric: true,
});

export function sortHomeItems<T extends AssessorSummary | AssessmentRun>(
  items: T[],
  sort: HomeSort,
): T[] {
  const name = (item: T) =>
    ("name" in item ? item.name : item.experiment_name)?.trim() ?? "";

  return [...items].sort((left, right) => {
    if (sort === "name-asc" || sort === "name-desc") {
      const a = name(left);
      const b = name(right);
      if (!a || !b) return Number(!a) - Number(!b);
      return names.compare(a, b) * (sort === "name-asc" ? 1 : -1);
    }
    const field = sort === "updated" ? "updated_at" : "inserted_at";
    const a = Date.parse(left[field]);
    const b = Date.parse(right[field]);
    if (Number.isNaN(a) || Number.isNaN(b)) {
      return Number(Number.isNaN(a)) - Number(Number.isNaN(b));
    }
    return sort === "oldest" ? a - b : b - a;
  });
}

// The configs endpoint only supports updated_at descending. Collect summaries
// before applying a different order so page boundaries follow the chosen sort.
export async function loadAssessorSummaries(
  source: Pick<AssessmentDataSource, "listAssessors">,
): Promise<AssessorSummary[]> {
  const items = new Map<string, AssessorSummary>();
  let skip = 0;
  while (true) {
    const page = await source.listAssessors({
      skip,
      limit: ASSESSOR_SUMMARY_PAGE_LIMIT,
    });
    const previousSize = items.size;
    for (const item of page.items) items.set(item.id, item);
    if (!page.hasMore || page.nextSkip <= skip || items.size === previousSize)
      break;
    skip = page.nextSkip;
  }
  return [...items.values()];
}
