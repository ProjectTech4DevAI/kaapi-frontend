"use client";

import {
  getVerdictBand,
  VERDICT_LABELS,
  VerdictBand,
} from "@/app/lib/utils/evaluation";

interface VerdictBadgeProps {
  value: number | string | null | undefined;
  dataType?: "NUMERIC" | "CATEGORICAL";
  name?: string;
  size?: "sm" | "md";
  /** When set, the numeric score is shown before the verdict, e.g. "Overall 3.38 · Good". */
  valueLabel?: string;
}

const VERDICT_CLASSES: Record<VerdictBand, string> = {
  good: "bg-status-success-bg text-status-success-text",
  needs_refinement: "bg-status-warning-bg text-status-warning-text",
  needs_improvement: "bg-status-error-bg text-status-error-text",
};

export default function VerdictBadge({
  value,
  dataType,
  name,
  size = "sm",
  valueLabel,
}: VerdictBadgeProps) {
  const band = getVerdictBand(value, dataType, name);
  if (!band) return null;

  const padding =
    size === "md" ? "px-2.5 py-1 text-xs" : "px-2 py-0.5 text-[10px]";

  return (
    <span
      className={`inline-flex items-center shrink-0 rounded-full font-semibold uppercase tracking-wide ${padding} ${VERDICT_CLASSES[band]}`}
    >
      {valueLabel && (
        <>
          <span className="font-medium normal-case tracking-normal mr-1">
            {valueLabel}
          </span>
          <span className="tabular-nums">{Number(value).toFixed(2)}</span>
          <span className="mx-1.5 opacity-40" aria-hidden="true">
            |
          </span>
        </>
      )}
      {VERDICT_LABELS[band]}
    </span>
  );
}
