"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { history } from "prosemirror-history";
import { Slice } from "prosemirror-model";
import { EditorState } from "prosemirror-state";
import { EditorView } from "prosemirror-view";
import {
  chipStyles,
  promptContent,
  promptSchema,
  promptText,
} from "@/app/lib/assessment/promptDocument";
import { editorKey } from "@/app/lib/assessment/promptKeys";
import { fieldTypeOf } from "@/app/lib/assessment/promptTokens";
import type {
  PromptZoneEditorProps,
  MentionDropdownProps,
  MentionColumnOption,
} from "@/app/lib/types/assessment";

interface Menu {
  name: string | null;
  position: { top: number; left: number };
  options: MentionColumnOption[];
  index: number;
  from: number;
}

function suggestions(
  view: EditorView,
  props: PromptZoneEditorProps,
): Menu | null {
  const { selection, doc } = view.state;
  if (!selection.empty) return null;
  const match = /(?:^|\s|[([])@([^@\s{}]*)$/.exec(
    doc.textBetween(0, selection.from, "", "\uFFFC"),
  );
  if (!match) return null;
  const query = match[1];
  const search = query.toLowerCase();
  const options = props.columns
    .filter((name) => name.toLowerCase().includes(search))
    .map((name) => ({
      name,
      type: fieldTypeOf(props.fieldTypes, name),
      isCreate: false,
    }));
  if (query && !options.some((o) => o.name.toLowerCase() === search)) {
    options.push({ name: query, type: "text", isCreate: true });
  }
  if (!options.length) return null;
  const rect = view.coordsAtPos(selection.from);
  const origin = view.dom.getBoundingClientRect();
  return {
    name: null,
    options,
    index: 0,
    from: selection.from - query.length - 1,
    position: {
      left: rect.left - origin.left,
      top: rect.bottom - origin.top + 4,
    },
  };
}

function initialState(props: PromptZoneEditorProps) {
  return EditorState.create({
    doc: promptSchema.node("doc", null, promptContent(props.value, props)),
    plugins: [history()],
  });
}

export function usePromptMentions(props: PromptZoneEditorProps) {
  const anchorRef = useRef<HTMLDivElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const editor = useRef<EditorView | null>(null);
  const latest = useRef(props);
  const [menu, setMenu] = useState<Menu | null>(null);

  function pick(option: MentionColumnOption) {
    const view = editor.current;
    if (!view || !menu) return;
    view.dispatch(
      view.state.tr
        .replaceWith(
          menu.from,
          view.state.selection.to,
          promptSchema.node("column", { name: option.name }),
        )
        .scrollIntoView(),
    );
    setMenu(null);
    view.focus();
  }

  function close() {
    setMenu(null);
    editor.current?.focus();
  }

  useLayoutEffect(() => {
    const host = anchorRef.current!;
    const view = new EditorView(host, {
      state: initialState(latest.current),
      attributes: {
        role: "textbox",
        "aria-label": latest.current.ariaLabel,
        "aria-multiline": "true",
        spellcheck: "false",
        class: "outline-none [overflow-wrap:anywhere]",
        style: "min-height:" + latest.current.minHeight + "px",
      },
      decorations: (state) => chipStyles(state.doc, latest.current),
      clipboardTextSerializer: (slice) =>
        promptText(slice.content, latest.current),
      clipboardTextParser: (text) =>
        new Slice(promptContent(text, latest.current), 0, 0),
      handlePaste(view, event) {
        const text = event.clipboardData?.getData("text/plain");
        if (!text) return false;
        view.dispatch(
          view.state.tr
            .replaceSelection(
              new Slice(
                promptContent(text.replace(/\r\n?/g, "\n"), latest.current),
                0,
                0,
              ),
            )
            .scrollIntoView(),
        );
        return true;
      },
      dispatchTransaction(tr) {
        this.updateState(this.state.apply(tr));
        if (tr.docChanged) {
          latest.current.onChange(
            promptText(this.state.doc.content, latest.current),
          );
          setMenu(this.composing ? null : suggestions(this, latest.current));
        } else if (tr.selectionSet) setMenu(null);
      },
      handleDOMEvents: {
        mousedown(_, event) {
          if ((event.target as Element).closest("[data-column]")) {
            event.preventDefault();
            return true;
          }
          setMenu(null);
          return false;
        },
        click(view, event) {
          const button = (event.target as Element).closest<HTMLElement>(
            "[data-column]",
          );
          if (!button) return false;
          const rect = button.getBoundingClientRect();
          const origin = view.dom.getBoundingClientRect();
          setMenu({
            name: button.dataset.column!,
            index: 0,
            from: 0,
            options: [],
            position: {
              top: rect.bottom - origin.top + 4,
              left: rect.left - origin.left,
            },
          });
          return true;
        },
      },
    });
    editor.current = view;
    return () => {
      view.destroy();
      editor.current = null;
    };
  }, []);

  useLayoutEffect(() => {
    const view = editor.current!;
    if (
      latest.current.value !== props.value &&
      promptText(view.state.doc.content, props) !== props.value
    ) {
      view.updateState(initialState(props));
    }
    latest.current = props;
    view.setProps({
      handleKeyDown(view, event) {
        if (event.isComposing) return false;
        if (menu && !menu.name) {
          if (event.key === "ArrowUp" || event.key === "ArrowDown") {
            const count = menu.options.length;
            setMenu({
              ...menu,
              index:
                (menu.index + count + (event.key === "ArrowUp" ? -1 : 1)) %
                count,
            });
            return true;
          }
          if (event.key === "Enter" || event.key === "Tab") {
            pick(menu.options[menu.index]);
            return true;
          }
        }
        return editorKey(view, event);
      },
    });
  });

  useLayoutEffect(() => {
    if (!menu) return;
    const outside = (event: Event) => {
      if (
        !anchorRef.current?.contains(event.target as Node) &&
        !dropdownRef.current?.contains(event.target as Node)
      )
        setMenu(null);
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        close();
      }
    };
    document.addEventListener("pointerdown", outside);
    document.addEventListener("focusin", outside);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("focusin", outside);
      document.removeEventListener("keydown", escape);
    };
  }, [menu]);

  const name = menu?.name;
  const dropdown: MentionDropdownProps | null = menu
    ? {
        anchorRef,
        dropdownRef,
        position: menu.position,
        activeIndex: menu.index,
        pendingField: menu.name,
        columnOptions: menu.options,
        onPickColumn: pick,
        onClose: close,
        fieldType: name ? fieldTypeOf(props.fieldTypes, name) : "text",
        required: !!name && props.fieldStrict[name] === true,
        onPickType: (type) => {
          if (name) props.onFieldType(name, type);
        },
        onPickStrict: (strict) => {
          if (name) props.onFieldStrict(name, strict);
        },
      }
    : null;
  return { anchorRef, dropdown };
}
