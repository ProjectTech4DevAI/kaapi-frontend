import { Select } from "@/app/components/ui";
import { SortIcon } from "@/app/components/icons";
import type { HomeSort } from "@/app/lib/types/assessment";

const options = [
  { value: "newest", label: "Newest first" },
  { value: "oldest", label: "Oldest first" },
  { value: "updated", label: "Recently updated" },
  { value: "name-asc", label: "Name A–Z" },
  { value: "name-desc", label: "Name Z–A" },
] satisfies { value: HomeSort; label: string }[];

export default function SortControl({
  list,
  value,
  onChange,
}: {
  list: "assessors" | "runs";
  value: HomeSort;
  onChange: (value: HomeSort) => void;
}) {
  const current = options.find((item) => item.value === value)?.label;
  return (
    <label className="relative flex h-9 shrink-0 items-center gap-1.5 rounded-lg border border-border bg-bg-primary px-2.5 text-xs font-medium text-text-secondary hover:text-accent-primary focus-within:ring-2 focus-within:ring-accent-primary">
      <SortIcon />
      <span className="hidden xl:inline">{current}</span>
      <Select
        title={`Sort by ${current}`}
        aria-label={`Sort ${list} by`}
        value={value}
        options={options}
        onChange={(event) => onChange(event.target.value as HomeSort)}
        className="absolute inset-0 size-full! opacity-0"
      />
    </label>
  );
}
