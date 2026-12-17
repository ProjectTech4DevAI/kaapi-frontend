import { DatabaseIcon } from "@/app/components/icons";
import type { RunRowMetaProps } from "@/app/lib/types/assessment";

export default function RunRowMeta({ row }: RunRowMetaProps) {
  const { assessment, assessorName, version, cost } = row;
  const dataset = assessment.submission_name;
  return (
    <div className="mt-1 flex min-w-0 items-center gap-2 text-[13px] text-text-secondary">
      {dataset && (
        <>
          <DatabaseIcon className="size-3.5 shrink-0" />
          <span className="max-w-[44%] truncate" title={dataset}>
            {dataset}
          </span>
          <span aria-hidden="true">·</span>
        </>
      )}
      <span className="truncate" title={assessorName}>
        {assessorName}
      </span>
      {version !== null && (
        <span className="shrink-0 rounded bg-neutral-100 px-1.5 py-0.5 text-[11px] font-medium">
          v{version}
        </span>
      )}
      {cost && <span>{cost}</span>}
    </div>
  );
}
