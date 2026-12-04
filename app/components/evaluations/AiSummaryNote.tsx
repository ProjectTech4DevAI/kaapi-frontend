"use client";

import { useState } from "react";
import { ChevronDownIcon, InfoIcon } from "@/app/components/icons";

interface AiSummaryNoteProps {
  summary: string;
  defaultExpanded?: boolean;
}

/** AI-written run summary. Collapsed it shows a two-line preview. */
export default function AiSummaryNote({
  summary,
  defaultExpanded = false,
}: AiSummaryNoteProps) {
  const [expanded, setExpanded] = useState(defaultExpanded);

  return (
    <div className="rounded-lg bg-accent-primary/5 border border-accent-primary/20 text-sm text-text-primary">
      <button
        type="button"
        onClick={() => setExpanded((prev) => !prev)}
        aria-expanded={expanded}
        className="w-full flex items-center justify-between gap-2 px-4 py-3 cursor-pointer text-left"
      >
        <span className="flex items-center gap-2 font-semibold">
          <InfoIcon className="w-4 h-4 shrink-0 text-accent-primary" />
          Summary
        </span>
        <span className="flex items-center gap-1 text-xs font-medium text-text-secondary">
          {expanded ? "Collapse" : "Expand"}
          <ChevronDownIcon
            className={`transition-transform ${expanded ? "rotate-180" : ""}`}
          />
        </span>
      </button>
      <p
        className={`px-4 pb-3 leading-relaxed whitespace-pre-line wrap-break-word ${expanded ? "" : "line-clamp-2"}`}
      >
        {summary}
      </p>
    </div>
  );
}
