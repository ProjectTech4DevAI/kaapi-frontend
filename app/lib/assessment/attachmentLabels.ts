import type { Attachment, PromptFieldType } from "@/app/lib/types/assessment";

// Attachments reach the model as file parts, so a `{COLUMN}` placeholder for
// one would stay in the prompt as a literal. Saved templates use a readable
// label instead, which turns back into a column chip when a version is opened.

type AttachmentType = Exclude<PromptFieldType, "text">;

const TYPE_WORDS: Record<AttachmentType, string> = {
  image: "image",
  pdf: "PDF",
  video: "video",
};

const LABEL_RE = /\[Attached (image|PDF|video): ([^\]\r\n]+)\]/g;

export function attachmentLabel(name: string, type: AttachmentType): string {
  // A name the label cannot carry keeps the placeholder form.
  if (/[\]\r\n]/.test(name)) return `{${name}}`;
  return `[Attached ${TYPE_WORDS[type]}: ${name}]`;
}

// Only labels of declared attachment columns are restored.
export function restoreAttachmentPlaceholders(
  template: string,
  attachments: Attachment[],
): string {
  const declared = new Set(
    attachments
      .filter((item) => item.type !== "text")
      .map((item) => item.column),
  );
  return template.replace(LABEL_RE, (label, _type: string, name: string) =>
    declared.has(name) ? `{${name}}` : label,
  );
}
