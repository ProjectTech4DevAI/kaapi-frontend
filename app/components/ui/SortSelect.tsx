import Select from "./Select";
import { SortIcon } from "@/app/components/icons";
import type { SortSelectProps } from "@/app/lib/types/ui";

export default function SortSelect<T extends string>({
  options,
  value,
  onChange,
  ariaLabel,
}: SortSelectProps<T>) {
  const current = options.find((item) => item.value === value)?.label;
  return (
    <label className="relative flex h-9 shrink-0 items-center gap-1.5 rounded-lg border border-border bg-bg-primary px-2.5 text-xs font-medium text-text-secondary hover:text-accent-primary focus-within:ring-2 focus-within:ring-accent-primary">
      <SortIcon />
      <span className="hidden xl:inline">{current}</span>
      <Select
        title={`Sort by ${current}`}
        aria-label={ariaLabel}
        value={value}
        options={options}
        onChange={(event) => onChange(event.target.value as T)}
        className="absolute inset-0 size-full! opacity-0"
      />
    </label>
  );
}
