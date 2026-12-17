"use client";

import { ChevronDownIcon } from "@/app/components/icons";
import type { AssessorVersionChipsProps } from "@/app/lib/types/assessment";

const chipBase =
  "rounded-full border px-2.5 py-[3px] text-[11px] font-semibold transition-colors cursor-pointer";
const chipIdle =
  "border-border bg-bg-secondary text-text-secondary hover:border-accent-muted hover:text-text-primary";
const chipSelected = "border-accent-primary bg-accent-primary text-white";

export default function AssessorVersionChips({
  assessor,
  versions,
  chipCount,
  selectedVersion,
  isExpanded,
  onSelectVersion,
  onToggleExpanded,
}: AssessorVersionChipsProps) {
  const recent = (versions ?? [])
    .slice(0, chipCount)
    .map((item) => item.version);
  if (selectedVersion && !recent.includes(selectedVersion))
    recent.push(selectedVersion);
  const hiddenCount = Math.max(0, (versions?.length ?? 0) - recent.length);
  const expandTitle = isExpanded
    ? "Hide versions"
    : hiddenCount
      ? `Show ${hiddenCount} older version${hiddenCount === 1 ? "" : "s"}`
      : "Show versions";

  return (
    <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
      {recent.map((version) => (
        <button
          key={version}
          type="button"
          onClick={() => onSelectVersion(assessor.id, version)}
          aria-pressed={selectedVersion === version}
          className={`${chipBase} ${
            selectedVersion === version ? chipSelected : chipIdle
          }`}
        >
          v{version}
        </button>
      ))}

      <button
        type="button"
        onClick={() => onToggleExpanded(assessor.id)}
        aria-expanded={isExpanded}
        aria-label={`${expandTitle} for ${assessor.name}`}
        title={expandTitle}
        className="inline-flex h-6 cursor-pointer items-center gap-1 rounded-md text-xs font-medium text-accent-primary hover:underline"
      >
        {isExpanded
          ? "Hide versions"
          : hiddenCount
            ? `+${hiddenCount} more`
            : "Versions"}
        <ChevronDownIcon
          className={`w-3 h-3 transition-transform ${isExpanded ? "rotate-180" : ""}`}
        />
      </button>
    </div>
  );
}
