"use client";

import { EditIcon, TrashIcon } from "@/app/components/icons";
import { Button } from "@/app/components/ui";
import { formatRelativeTime } from "@/app/lib/utils";
import { ASSESSOR_VERSION_CHIP_COUNT } from "@/app/lib/assessment/constants";
import AssessorVersionChips from "./AssessorVersionChips";
import AssessorVersionList from "./AssessorVersionList";
import type { AssessorRowProps } from "@/app/lib/types/assessment";

const MENU_ITEM_CLASSES = "justify-start! rounded-md! py-2! text-[13px]!";

function AssessorActions({
  assessor,
  versions,
  selection,
  onLoadVersions,
  onEditVersion,
  onRequestDeleteAssessor,
  deletingKey,
}: AssessorRowProps) {
  const version =
    selection?.configId === assessor.id
      ? selection.version
      : versions?.[0]?.version;
  return (
    <details
      className="relative shrink-0"
      onToggle={({ currentTarget }) => {
        if (!currentTarget.open) return;
        if (!versions && !version) void onLoadVersions(assessor.id);
        currentTarget
          .querySelector("div")
          ?.scrollIntoView({ block: "nearest" });
      }}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget))
          event.currentTarget.open = false;
      }}
      onKeyDown={(event) => {
        if (event.key === "Escape") {
          event.currentTarget.open = false;
          event.currentTarget.querySelector("summary")?.focus();
        }
      }}
    >
      <summary
        aria-label={`Actions for ${assessor.name}`}
        title="Edit or delete assessor"
        className="flex h-6 w-8 cursor-pointer list-none items-center justify-center rounded-md text-xl text-text-secondary hover:bg-neutral-100 [&::-webkit-details-marker]:hidden"
      >
        ⋯
      </summary>
      <div
        className="absolute right-0 z-10 mt-1 w-44 rounded-lg border border-border bg-bg-primary p-1 text-[13px] shadow-md"
        onMouseDown={(event) => event.preventDefault()}
      >
        <Button
          type="button"
          variant="ghost"
          size="sm"
          fullWidth
          disabled={!version}
          className={`${MENU_ITEM_CLASSES} text-text-primary!`}
          onClick={() =>
            version &&
            onEditVersion({
              configId: assessor.id,
              version,
              assessorName: assessor.name,
            })
          }
        >
          <EditIcon className="size-3.5" /> Edit{" "}
          {version ? `v${version}` : "assessor"}
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          fullWidth
          disabled={deletingKey === assessor.id}
          className={`${MENU_ITEM_CLASSES} text-status-error-text! hover:bg-status-error-bg!`}
          onClick={(event) => {
            const menu = event.currentTarget.closest("details");
            if (menu) menu.open = false;
            onRequestDeleteAssessor(assessor);
          }}
        >
          <TrashIcon className="size-3.5" /> Delete assessor
        </Button>
      </div>
    </details>
  );
}

export default function AssessorRow(props: AssessorRowProps) {
  const {
    assessor,
    selection,
    versions,
    isExpanded,
    deletingKey,
    onSelectAssessor,
    onSelectVersion,
    onToggleExpanded,
    onRequestDeleteVersion,
  } = props;
  const selectedVersion =
    selection?.configId === assessor.id ? selection.version : null;

  return (
    <article
      className={`shrink-0 rounded-xl border px-4 py-3 transition-colors ${selectedVersion ? "border-accent-primary bg-accent-primary/5" : "border-border bg-bg-primary hover:border-accent-muted"}`}
    >
      <div className="flex items-start gap-2">
        <button
          type="button"
          onClick={() => onSelectAssessor(assessor.id)}
          aria-pressed={selectedVersion !== null}
          title={`${assessor.name} · Select latest version`}
          className="min-w-0 flex-1 cursor-pointer text-left"
        >
          <span
            className={`block truncate text-sm font-semibold leading-6 ${selectedVersion ? "text-accent-primary" : "text-text-primary"}`}
          >
            {assessor.name}
          </span>
          {assessor.description && (
            <span
              title={assessor.description}
              className={`mt-0.5 block text-[13px] text-text-secondary ${isExpanded ? "break-words" : "truncate"}`}
            >
              {assessor.description}
            </span>
          )}
        </button>
        <AssessorActions {...props} />
      </div>
      <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
        <AssessorVersionChips
          assessor={assessor}
          versions={versions}
          chipCount={ASSESSOR_VERSION_CHIP_COUNT}
          selectedVersion={selectedVersion}
          isExpanded={isExpanded}
          onSelectVersion={onSelectVersion}
          onToggleExpanded={onToggleExpanded}
        />
        <span className="text-xs text-text-secondary">
          Updated {formatRelativeTime(assessor.updated_at)}
        </span>
      </div>
      {isExpanded && (
        <AssessorVersionList
          configId={assessor.id}
          versions={versions}
          selectedVersion={selectedVersion}
          deletingKey={deletingKey}
          onSelectVersion={onSelectVersion}
          onRequestDeleteVersion={onRequestDeleteVersion}
        />
      )}
    </article>
  );
}
