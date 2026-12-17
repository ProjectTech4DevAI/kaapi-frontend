import { Fragment, Schema, type Node } from "prosemirror-model";
import { Decoration, DecorationSet } from "prosemirror-view";
import type { PromptZoneEditorProps } from "@/app/lib/types/assessment";
import { canonicalToken, fieldTypeOf, splitTokens } from "./promptTokens";

export const promptSchema = new Schema({
  nodes: {
    doc: { content: "inline*", whitespace: "pre" },
    text: { group: "inline" },
    column: {
      group: "inline",
      inline: true,
      atom: true,
      selectable: false,
      attrs: { name: {} },
      // A span, not a <button>: WebKit treats buttons as atomic boxes and will
      // not put the caret on their far side.
      toDOM: ({ attrs }) => [
        "span",
        {
          role: "button",
          tabindex: "-1",
          contenteditable: "false",
          "data-column": attrs.name,
          title: attrs.name,
          "aria-haspopup": "dialog",
          class:
            "group/column inline-flex h-[26px] max-w-full w-fit cursor-pointer items-center gap-1.5 rounded-full border px-2 align-middle text-xs font-medium before:shrink-0 before:text-[10px] before:font-bold before:content-[attr(data-type)] after:shrink-0 after:content-['⌄'] hover:brightness-95 focus-visible:outline-2 focus-visible:outline-accent-primary",
        },
        ["span", { class: "truncate" }, attrs.name],
        [
          "span",
          {
            "aria-hidden": "true",
            class:
              "hidden shrink-0 rounded-full bg-blue-700 px-1.5 text-[10px] leading-4 font-semibold text-white group-data-[required=true]/column:inline",
          },
          "Required",
        ],
      ],
    },
  },
});

type Settings = Pick<
  PromptZoneEditorProps,
  "columns" | "fieldTypes" | "fieldStrict"
>;

export function promptContent(value: string, settings: Settings) {
  return Fragment.fromArray(
    splitTokens(value, settings.columns, settings.fieldTypes).map((segment) =>
      segment.name
        ? promptSchema.node("column", { name: segment.name })
        : promptSchema.text(segment.text),
    ),
  );
}

export function promptText(content: Fragment, { fieldTypes }: Settings) {
  let result = "";
  content.forEach((node, _, index) => {
    if (node.isText) {
      result += node.text;
      return;
    }
    const name = node.attrs.name;
    const next = content.maybeChild(index + 1)?.text;
    result += canonicalToken(name, fieldTypeOf(fieldTypes, name), next);
  });
  return result;
}

const badges = { text: "Aa", image: "IMG", pdf: "PDF", video: "VID" };

export function chipStyles(
  doc: Node,
  { columns, fieldTypes, fieldStrict }: Settings,
) {
  const decorations: Decoration[] = [];
  doc.forEach((node, pos) => {
    if (node.isText) return;
    const name = node.attrs.name;
    const type = fieldTypeOf(fieldTypes, name);
    const required = fieldStrict[name] === true;
    const known = columns.includes(name);
    decorations.push(
      Decoration.node(pos, pos + node.nodeSize, {
        class: known
          ? "border-blue-200 bg-blue-50 text-blue-800"
          : "border-amber-300 bg-amber-50 text-amber-900",
        style: "max-width:min(240px,100%)",
        "data-type": badges[type],
        "data-required": String(required),
        "aria-label": [
          name,
          type,
          required ? "required" : "optional",
          known ? "" : "missing column",
        ]
          .filter(Boolean)
          .join(", "),
      }),
    );
  });
  return DecorationSet.create(doc, decorations);
}
