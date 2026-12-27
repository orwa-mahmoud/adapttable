import { afterEach, expect, it, vi } from "vitest";

import { holdFocusThroughMove } from "./holdFocusThroughMove";

afterEach(() => {
  document.body.replaceChildren();
});

function table() {
  document.body.innerHTML =
    "<div><p><input value='Draft' /></p><p><button>Next</button></p></div>";
  const root = document.querySelector("div")!;
  const editor = document.querySelector("input")!;
  const left = vi.fn();
  editor.addEventListener("blur", left);
  editor.focus();
  editor.setSelectionRange(1, 3);
  return { root, editor, left, row: root.querySelector("p")! };
}

it("keeps an editor's focus and selection while its row is moved", () => {
  const { root, editor, left, row } = table();
  const release = holdFocusThroughMove(editor, root);
  // A browser reports the row taken out as the reader leaving the field.
  editor.blur();
  root.append(row);
  release();
  expect(left).not.toHaveBeenCalled();
  expect(document.activeElement).toBe(editor);
  expect([editor.selectionStart, editor.selectionEnd]).toEqual([1, 3]);
  editor.blur();
  expect(left).toHaveBeenCalledOnce();
});

it("leaves the focus where it went, and a row that is gone alone", () => {
  const { root, editor, row } = table();
  const next = document.querySelector("button")!;
  const release = holdFocusThroughMove(editor, root);
  next.focus();
  release();
  expect(document.activeElement).toBe(next);
  editor.focus();
  const gone = holdFocusThroughMove(editor, root);
  row.remove();
  gone();
  expect(document.activeElement).toBe(document.body);
});
