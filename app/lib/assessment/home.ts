import {
  RUN_FILTER_ALL,
  type AssessmentRun,
  type AssessorSummary,
  type AssessorSelection,
  type HomeRunRow,
  type RunFilterValue,
  type StageProgress,
} from "@/app/lib/types/assessment";
import {
  formatStatusLabel,
  getStageProgress,
  isActiveStatus,
} from "@/app/lib/assessment/results";
import { RUN_STATUS_FILTERS } from "@/app/lib/assessment/constants";
import type { SelectOption } from "@/app/lib/types/ui";

export const assessorFilterValue = (configId: string) => `a:${configId}`;
export const versionFilterValue = (configId: string, version: number) =>
  `v:${configId}:${version}`;

export function buildHomeRunRows(
  assessments: AssessmentRun[],
  assessors: AssessorSummary[],
): HomeRunRow[] {
  const byId = new Map(assessors.map((item) => [item.id, item]));

  return assessments.map((assessment) => toRunRow(assessment, byId));
}

function stagesOf(assessment: AssessmentRun): StageProgress[] {
  const stages = assessment.stages ?? [];
  if (!assessment.stage || stages.length === 0) return [];
  return getStageProgress({
    stage: assessment.stage,
    stage_status: assessment.stage_status ?? null,
    pipeline: {
      stages: stages.map((stage, index) => ({ stage, order: index + 1 })),
    },
  });
}

function assessorFacts(assessor: AssessorSummary | undefined): {
  assessorName: string;
} {
  return { assessorName: assessor?.name ?? "Unknown assessor" };
}

function toRunRow(
  assessment: AssessmentRun,
  assessors: Map<string, AssessorSummary>,
): HomeRunRow {
  const configId = assessment.config?.id ?? "";
  const assessor = assessors.get(configId);

  return {
    assessment,
    ...assessorFacts(assessor),
    version: assessment.config?.version ?? null,
    cost: null,
    stages: stagesOf(assessment),
    isActive: isActiveStatus(assessment.status),
  };
}

export function buildRunStatusOptions(
  assessments: AssessmentRun[],
  current: string,
): SelectOption[] {
  const statuses = new Set<string>([
    ...RUN_STATUS_FILTERS,
    ...assessments.map((item) => item.status),
    current,
  ]);
  return [
    { value: "", label: "All statuses" },
    ...[...statuses].filter(Boolean).map((value) => {
      const label = formatStatusLabel(value);
      return { value, label: label.charAt(0).toUpperCase() + label.slice(1) };
    }),
  ];
}

export function buildRunFilterOptions(
  assessors: AssessorSummary[],
  assessments: AssessmentRun[],
  selection?: AssessorSelection | null,
): SelectOption[] {
  const options: SelectOption[] = [
    { value: RUN_FILTER_ALL, label: "All runs" },
  ];

  assessors.forEach((assessor) => {
    options.push({
      value: assessorFilterValue(assessor.id),
      label: `${assessor.name} — all versions`,
    });

    const selected =
      selection?.configId === assessor.id ? [selection.version] : [];
    const versions = [
      ...new Set([
        ...selected,
        ...assessments
          .filter((run) => run.config?.id === assessor.id)
          .map((run) => run.config?.version)
          .filter((version): version is number => typeof version === "number"),
      ]),
    ].sort((left, right) => right - left);

    versions.forEach((version) => {
      options.push({
        value: versionFilterValue(assessor.id, version),
        label: `${assessor.name} v${version}`,
      });
    });
  });

  return options;
}

export function matchesRunFilter(
  row: HomeRunRow,
  filter: RunFilterValue,
): boolean {
  if (filter === RUN_FILTER_ALL) return true;
  const config = row.assessment.config;
  if (!config?.id) return false;

  if (filter.startsWith("a:")) return config.id === filter.slice(2);

  const [, configId, version] = filter.split(":");
  return config.id === configId && config.version === Number(version);
}
