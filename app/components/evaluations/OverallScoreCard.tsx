"use client";

import { useState } from "react";
import type { EvalLatency, OverallScore } from "@/app/lib/types/evaluation";
import {
  getVerdictBand,
  VERDICT_DOT_CLASSES,
} from "@/app/lib/utils/evaluation";
import { ChevronDownIcon } from "@/app/components/icons";
import { ClockIcon } from "@/app/components/icons/evaluations";
import MarkdownContent from "@/app/components/chat/MarkdownContent";
import OverallScoreRing from "./OverallScoreRing";

interface OverallScoreCardProps {
  overall: OverallScore;
  summary?: string | null;
  latency?: EvalLatency | null;
}

const SUMMARY_COLLAPSE_CHARS = 320;

/** Fades the clamped summary out at the bottom, whatever the background. */
const CLAMP_FADE: React.CSSProperties = {
  maskImage: "linear-gradient(to bottom, black 55%, transparent)",
  WebkitMaskImage: "linear-gradient(to bottom, black 55%, transparent)",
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
  const responseMs = latency?.response?.avg_latency_ms;
  const isLong = (summary?.length ?? 0) > SUMMARY_COLLAPSE_CHARS;
  const isClamped = isLong && !expanded;

  return (
    <div className="rounded-xl p-5 flex flex-col sm:flex-row items-start gap-5 border border-accent-subtle/60 bg-accent-primary/5 shadow-md">
      <OverallScoreRing score={overall.overall_score} />

      <div className="min-w-0 flex-1 space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-semibold bg-bg-primary text-text-primary shadow-sm">
            <span
              className={`w-2 h-2 rounded-full shrink-0 ${VERDICT_DOT_CLASSES[band]}`}
              aria-hidden="true"
            />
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
              className={isClamped ? "max-h-24 overflow-hidden" : ""}
              style={isClamped ? CLAMP_FADE : undefined}
            >
              <MarkdownContent
                text={summary}
                className="text-sm leading-relaxed text-text-primary"
              />
            </div>
            {isLong && (
              <button
                type="button"
                onClick={() => setExpanded((prev) => !prev)}
                aria-expanded={expanded}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium bg-bg-primary text-accent-primary shadow-sm cursor-pointer hover:bg-accent-primary/5 transition-colors"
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
