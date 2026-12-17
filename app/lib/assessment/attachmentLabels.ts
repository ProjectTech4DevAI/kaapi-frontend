import type { Attachment, AttachmentType } from "@/app/lib/types/assessment";

const TYPE_WORDS: Record<AttachmentType, string> = {
  image: "image",
  pdf: "PDF",
  video: "video",
};

const LABEL_RE = /\[Attached (image|PDF|video): ([^\]\r\n]+)\]/g;

export function attachmentLabel(name: string, type: AttachmentType): string {
  if (/[\]\r\n]/.test(name)) return `{${name}}`;
  return `[Attached ${TYPE_WORDS[type]}: ${name}]`;
}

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
