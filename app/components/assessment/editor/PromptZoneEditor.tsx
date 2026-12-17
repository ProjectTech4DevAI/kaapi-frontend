"use client";

import "prosemirror-view/style/prosemirror.css";
import { usePromptMentions } from "@/app/hooks/usePromptMentions";
import MentionDropdown from "./MentionDropdown";
import type { PromptZoneEditorProps } from "@/app/lib/types/assessment";

export default function PromptZoneEditor(props: PromptZoneEditorProps) {
  if (props.enableMentions) return <SubmissionEditor {...props} />;
  const { value, minHeight, placeholder, ariaLabel, onChange } = props;
  return (
    <div className="grid text-sm leading-5" style={{ minHeight }}>
      <pre
        aria-hidden
        className="invisible col-start-1 row-start-1 font-sans whitespace-pre-wrap [overflow-wrap:anywhere]"
      >
        {value || placeholder}
        {"\u200b"}
      </pre>
      <textarea
        aria-label={ariaLabel}
        spellCheck={false}
        placeholder={placeholder}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="col-start-1 row-start-1 w-full resize-none overflow-hidden bg-transparent text-text-primary outline-none placeholder:text-text-secondary/70"
      />
    </div>
  );
}

function SubmissionEditor(props: PromptZoneEditorProps) {
  const { anchorRef, dropdown } = usePromptMentions(props);
  return (
    <div className="relative text-sm leading-6 text-text-primary">
      {!props.value && (
        <span
          aria-hidden
          className="pointer-events-none absolute text-text-secondary/70"
        >
          {props.placeholder}
        </span>
      )}
      <div ref={anchorRef} />
      {dropdown && (
        <MentionDropdown key={dropdown.pendingField} {...dropdown} />
      )}
    </div>
  );
}
