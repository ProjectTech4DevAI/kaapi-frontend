"use client";

import { LockClosedIcon } from "@/app/components/icons";
import PreviewMarkdown from "./PreviewMarkdown";
import { buildPreviewMarkdown } from "@/app/lib/assessment/promptTokens";
import { PREVIEW_EXAMPLE_LABEL } from "@/app/lib/assessment/previewExamples";
import type {
  PreviewExample,
  PreviewPaneProps,
} from "@/app/lib/types/assessment";

export default function PreviewPane({
  paneRef,
  zones,
  columns,
  fieldTypes,
  sampleRow,
  disabledNote,
  example,
}: PreviewPaneProps) {
  const markdown = disabledNote
    ? ""
    : buildPreviewMarkdown({ zones, columns, fieldTypes, sampleRow });
  const showExample = !markdown && example;

  return (
    <div
      ref={paneRef}
      className="min-h-0 flex-1 overflow-auto bg-accent-subtle/10 px-7 py-5"
    >
      <div className="mb-2 flex items-center gap-2 text-[11px] font-semibold tracking-wider uppercase text-text-secondary">
        Preview
        <span className="inline-flex items-center gap-1.5 rounded-full border border-accent-subtle bg-accent-primary/10 px-2 py-0.5 text-[10px] font-semibold tracking-wide text-accent-primary">
          <LockClosedIcon className="h-2.5 w-2.5" />
          Read only
        </span>
      </div>

      {disabledNote && (
        <p className="mb-4 text-sm leading-7 text-text-secondary">
          {disabledNote}
        </p>
      )}

      {showExample ? (
        <ExamplePreview example={example} />
      ) : disabledNote ? null : (
        <>
          <p className="mb-3.5 max-w-[760px] text-xs leading-5 text-text-secondary">
            A sample of the prompt the AI sees for one submission, filled in
            with row 1 of the selected set. Edit it on the left.
          </p>

          {!markdown ? (
            <p className="text-sm leading-7 text-text-secondary">
              Start typing in the editor — the assembled prompt previews here
              with row 1 of the submission set filled in.
            </p>
          ) : (
            <PreviewMarkdown markdown={markdown} fieldTypes={fieldTypes} />
          )}
        </>
      )}
    </div>
  );
}

function ExamplePreview({ example }: { example: PreviewExample }) {
  return (
    <div className="text-text-secondary">
      <p className="mb-2 text-[10px] font-semibold tracking-wider uppercase">
        {PREVIEW_EXAMPLE_LABEL}
      </p>
      <div className="opacity-70">
        <PreviewMarkdown
          markdown={buildPreviewMarkdown(example)}
          fieldTypes={example.fieldTypes}
        />
      </div>
    </div>
  );
}
