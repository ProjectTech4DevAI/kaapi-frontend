import type {
  Attachment,
  PromptFieldType,
  PromptSegment,
  PromptZones,
} from "@/app/lib/types/assessment";

import {
  attachmentLabel,
  restoreAttachmentPlaceholders,
} from "@/app/lib/assessment/attachmentLabels";

// Braces delimit full spreadsheet headers, including spaces and punctuation.
export const PLACEHOLDER_RE = /\{(?![ \t]*"[^"\r\n]*"[ \t]*:)([^{}\r\n]+)\}/g;
export const TOKEN_RE = new RegExp(
  [/@[A-Za-z_]\w*/, PLACEHOLDER_RE, /<[A-Za-z_]\w*>/]
    .map((pattern) => pattern.source)
    .join("|"),
  "g",
);

export const PROMPT_FIELD_TYPE_LABELS: Record<PromptFieldType, string> = {
  text: "Text",
  image: "Image (link)",
  pdf: "PDF (link)",
  video: "Video (link)",
};

export function templatePlaceholders(template: string): string[] {
  return [
    ...new Set([...template.matchAll(PLACEHOLDER_RE)].map((match) => match[1])),
  ];
}

export function tokenName(raw: string): string {
  return raw.startsWith("@") ? raw.slice(1) : raw.slice(1, -1);
}

export function fieldTypeOf(
  fieldTypes: Record<string, PromptFieldType>,
  name: string,
): PromptFieldType {
  return Object.hasOwn(fieldTypes, name) ? fieldTypes[name] : "text";
}

export function canonicalToken(
  name: string,
  type: PromptFieldType,
  following = "",
): string {
  if (/^\w/.test(following) || !/^[A-Za-z_]\w*$/.test(name))
    return "{" + name + "}";
  return type === "text" ? `@${name}` : `<${name}>`;
}

function segmentKind(
  name: string,
  columns: string[],
  fieldTypes: Record<string, PromptFieldType>,
): PromptSegment["kind"] {
  if (!columns.includes(name)) return "unknown";
  return fieldTypeOf(fieldTypes, name) === "text" ? "text" : "attachment";
}

export function splitTokens(
  text: string,
  columns: string[],
  fieldTypes: Record<string, PromptFieldType>,
): PromptSegment[] {
  const segments: PromptSegment[] = [];
  let last = 0;

  for (const match of text.matchAll(TOKEN_RE)) {
    const index = match.index ?? 0;
    if (index > last) {
      segments.push({ kind: "plain", text: text.slice(last, index) });
    }
    const name = tokenName(match[0]);
    segments.push({
      kind: segmentKind(name, columns, fieldTypes),
      text: match[0],
      name,
    });
    last = index + match[0].length;
  }

  if (last < text.length) {
    segments.push({ kind: "plain", text: text.slice(last) });
  }
  return segments;
}

export function rewriteToken(
  text: string,
  name: string,
  type: PromptFieldType,
): string {
  return text.replace(TOKEN_RE, (raw, _capture, offset) =>
    tokenName(raw) === name
      ? canonicalToken(name, type, text[offset + raw.length])
      : raw,
  );
}

// Columns become links with a `chip:` scheme so they survive markdown
// parsing (inside bold, lists, ...) and can be drawn as chips afterwards.
export const CHIP_SCHEME = "chip:";
const PREVIEW_VALUE_LIMIT = 260;

const escapeMarkdown = (text: string): string =>
  text.replace(/[\\`*_[\]<>~|]/g, "\\$&").replace(/\s*\n\s*/g, " ");

function chipLink(label: string, kind: string, name = ""): string {
  const target = encodeURIComponent(name).replace(/[()]/g, (paren) =>
    paren === "(" ? "%28" : "%29",
  );
  return `[${escapeMarkdown(label)}](${CHIP_SCHEME}${kind}:${target})`;
}

function previewSegment(
  segment: PromptSegment,
  sampleRow: Record<string, string>,
): string {
  if (segment.kind === "plain" || !segment.name) return segment.text;
  if (segment.kind === "attachment") {
    return chipLink(segment.name, "attachment", segment.name);
  }
  if (segment.kind === "text") {
    const value = sampleRow[segment.name];
    if (value) {
      const shown =
        value.length > PREVIEW_VALUE_LIMIT
          ? `${value.slice(0, PREVIEW_VALUE_LIMIT)}…`
          : value;
      return chipLink(shown, "text");
    }
  }
  return chipLink(segment.text, "unknown");
}

// The prompt as the AI sees it: markdown with each column filled from row 1.
export function buildPreviewMarkdown(params: {
  zones: PromptZones;
  columns: string[];
  fieldTypes: Record<string, PromptFieldType>;
  sampleRow: Record<string, string>;
}): string {
  const { zones, columns, fieldTypes, sampleRow } = params;
  const sections: [string, string][] = [
    ["Instructions", zones.instructions],
    ["Submission", zones.submission],
  ];

  return sections
    .filter(([, text]) => text.trim())
    .map(([title, text]) => {
      const body = splitTokens(text, columns, fieldTypes)
        .map((segment) => previewSegment(segment, sampleRow))
        .join("");
      return `# ${title}\n\n${body}`;
    })
    .join("\n\n");
}

export function toWireTemplate(
  text: string,
  fieldTypes: Record<string, PromptFieldType>,
): { template: string; attachments: Attachment[] } {
  const attachments: Attachment[] = [];

  const template = text.replace(TOKEN_RE, (raw) => {
    const name = tokenName(raw);
    const type = fieldTypeOf(fieldTypes, name);
    if (type !== "text" && !attachments.some((item) => item.column === name)) {
      attachments.push({ column: name, type, format: "url" });
    }
    return type === "text" ? `{${name}}` : attachmentLabel(name, type);
  });

  return { template, attachments };
}

export function fromWireTemplate(
  template: string,
  attachments: Attachment[],
): string {
  const byColumn = new Map(attachments.map((item) => [item.column, item.type]));
  const wire = restoreAttachmentPlaceholders(template, attachments);
  return wire.replace(TOKEN_RE, (raw, _capture, offset) => {
    const name = tokenName(raw);
    const type = byColumn.get(name);
    return canonicalToken(name, type ?? "text", wire[offset + raw.length]);
  });
}

export function fieldTypesFromAttachments(
  attachments: Attachment[],
): Record<string, PromptFieldType> {
  return Object.fromEntries(
    attachments
      .filter((item) => item.type !== "text")
      .map((item) => [item.column, item.type]),
  );
}
