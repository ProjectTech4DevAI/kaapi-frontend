import { redo, undo } from "prosemirror-history";
import { TextSelection } from "prosemirror-state";
import type { EditorView } from "prosemirror-view";

// Column chips are non-editable atoms, and browsers refuse to put the caret
// on the far side of one. Step over it ourselves so arrows always pass it.
function stepOverChip(view: EditorView, event: KeyboardEvent): boolean {
  const forward = event.key === "ArrowRight";
  if (!forward && event.key !== "ArrowLeft") return false;
  if (event.metaKey || event.ctrlKey || event.altKey) return false;

  const { selection, doc } = view.state;
  const head = selection.head;
  const $head = doc.resolve(head);
  const chip = forward ? $head.nodeAfter : $head.nodeBefore;
  if (!chip || chip.isText) return false;
  if (!selection.empty && !event.shiftKey) return false;

  const target = head + (forward ? chip.nodeSize : -chip.nodeSize);
  const next = event.shiftKey
    ? TextSelection.create(doc, selection.anchor, target)
    : TextSelection.create(doc, target);
  view.dispatch(view.state.tr.setSelection(next).scrollIntoView());
  return true;
}

export function editorKey(view: EditorView, event: KeyboardEvent) {
  if (stepOverChip(view, event)) return true;
  if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "z") {
    return (event.shiftKey ? redo : undo)(view.state, view.dispatch);
  }
  if (event.key === "Enter") {
    view.dispatch(view.state.tr.insertText("\n").scrollIntoView());
    return true;
  }
  return false;
}
