"use client";

import { useState } from "react";
import type { EvalLatency, OverallScore } from "@/app/lib/types/evaluation";
import { getVerdictBand, VerdictBand } from "@/app/lib/utils/evaluation";
import {
  CheckCircleIcon,
  ChevronDownIcon,
  ErrorCircleIcon,
  WarningTriangleIcon,
} from "@/app/components/icons";
import { ClockIcon } from "@/app/components/icons/evaluations";
import MarkdownContent from "@/app/components/chat/MarkdownContent";
import OverallScoreRing from "./OverallScoreRing";

interface OverallScoreCardProps {
  overall: OverallScore;
  summary?: string | null;
  latency?: EvalLatency | null;
}

const SUMMARY_COLLAPSE_CHARS = 320;

const TONES: Record<
  VerdictBand,
  {
    box: string;
    border: string;
    accent: string;
    chip: string;
    fade: string;
    Icon: typeof CheckCircleIcon;
  }
> = {
  good: {
    box: "bg-status-success-bg",
    border: "border-status-success-border",
    accent: "text-status-success",
    chip: "bg-status-success/15 text-status-success-text",
    fade: "from-status-success-bg",
    Icon: CheckCircleIcon,
  },
  needs_refinement: {
    box: "bg-status-warning-bg",
    border: "border-status-warning-border",
    accent: "text-status-warning",
    chip: "bg-status-warning/20 text-status-warning-text",
    fade: "from-status-warning-bg",
    Icon: WarningTriangleIcon,
  },
  needs_improvement: {
    box: "bg-status-error-bg",
    border: "border-status-error-border",
    accent: "text-status-error",
    chip: "bg-status-error/15 text-status-error-text",
    fade: "from-status-error-bg",
    Icon: ErrorCircleIcon,
  },
};

function formatLatency(ms: number): string {
  return ms >= 1000 ? `${(ms / 1000).toFixed(1)} s` : `${Math.round(ms)} ms`;
}

/**
 * Run-level rollup: score gauge, verdict, average response time and the AI
 * summary. Per-metric scores are not repeated here; Metrics Overview has them.
 */
export default function OverallScoreCard({
  overall,
  summary,
  latency,
}: OverallScoreCardProps) {
  const [expanded, setExpanded] = useState(false);
  const band =
    getVerdictBand(overall.overall_score, "NUMERIC") ?? "needs_refinement";
  const tone = TONES[band];
  const responseMs = latency?.response?.avg_latency_ms;
  const isLong = (summary?.length ?? 0) > SUMMARY_COLLAPSE_CHARS;
  const isClamped = isLong && !expanded;

  return (
    <div
      className={`rounded-xl p-5 flex flex-col sm:flex-row items-start gap-5 border shadow-md ${tone.box} ${tone.border}`}
    >
      <OverallScoreRing
        score={overall.overall_score}
        colorClass={tone.accent}
      />

      <div className="min-w-0 flex-1 space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold ${tone.chip}`}
          >
            <tone.Icon className="w-4 h-4 shrink-0" />
            {overall.verdict}
          </span>
          {typeof responseMs === "number" && (
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs bg-bg-primary text-text-primary shadow-sm">
              <ClockIcon className="shrink-0 text-text-secondary" />
              Avg response time
              <span className="font-semibold tabular-nums">
                {formatLatency(responseMs)}
              </span>
            </span>
          )}
        </div>

        {summary && (
          <>
            <div
              className={`relative ${isClamped ? "max-h-24 overflow-hidden" : ""}`}
            >
              <MarkdownContent
                text={summary}
                className="text-sm leading-relaxed text-text-primary"
              />
              {isClamped && (
                <div
                  className={`pointer-events-none absolute inset-x-0 bottom-0 h-10 bg-linear-to-t to-transparent ${tone.fade}`}
                />
              )}
            </div>
            {isLong && (
              <button
                type="button"
                onClick={() => setExpanded((prev) => !prev)}
                aria-expanded={expanded}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium bg-bg-primary text-text-primary shadow-sm cursor-pointer"
              >
                {expanded ? "Show less" : "Read full summary"}
                <ChevronDownIcon
                  className={`transition-transform ${expanded ? "rotate-180" : ""}`}
                />
              </button>
            )}
          </>
        )}
      </div>
    </div>
  );
}
