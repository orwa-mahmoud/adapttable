// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";

import { openEditorFromCell } from "./cellGesture";

afterEach(() => {
  document.body.replaceChildren();
});

function table() {
  document.body.innerHTML = `
    <table data-adapttable-part="root"><tbody><tr data-adapttable-part="row">
      <td data-adapttable-part="cell" id="editable">
        <div id="padding"></div>
        <a href="#note" id="link">Note</a>
        <button data-adapttable-part="edit-cell-activate"><b id="text">Ada</b></button>
      </td>
      <td data-adapttable-part="cell" id="plain"></td>
    </tr></tbody></table>`;
  const byId = (id: string) => document.getElementById(id)!;
  const opened = vi.fn();
  const row = vi.fn();
  const button = document.querySelector(
    '[data-adapttable-part="edit-cell-activate"]'
  )!;
  for (const type of ["click", "dblclick"]) {
    button.addEventListener(type, () => opened(type));
    document
      .querySelector("tr")!
      .addEventListener(type, (event) => row(type, event.target));
  }
  const press = (id: string, type: string) =>
    byId(id).dispatchEvent(new MouseEvent(type, { bubbles: true }));
  return { root: document.querySelector("table")!, button, opened, row, press };
}

describe("openEditorFromCell", () => {
  it("hands a double-click beside the value to the edit button, once", () => {
    const { root, button, opened, row, press } = table();
    openEditorFromCell(root);
    press("padding", "dblclick");
    press("editable", "dblclick");
    expect(opened.mock.calls).toEqual([["dblclick"], ["dblclick"]]);
    // The row hears each gesture once, from the button.
    expect(row.mock.calls).toEqual([
      ["dblclick", button],
      ["dblclick", button],
    ]);
  });

  it("leaves a double-click on the value to the button itself", () => {
    const { root, opened, press } = table();
    openEditorFromCell(root);
    press("text", "dblclick");
    expect(opened).toHaveBeenCalledTimes(1);
  });

  it("leaves single clicks alone until one click opens the editor", () => {
    const { root, opened, press } = table();
    const stop = openEditorFromCell(root, "doubleClick");
    press("padding", "click");
    expect(opened).not.toHaveBeenCalled();
    stop();
    openEditorFromCell(root, "click");
    press("padding", "click");
    press("padding", "dblclick");
    expect(opened.mock.calls).toEqual([["click"]]);
  });

  it("leaves another control in the cell, and a cell with no edit button", () => {
    const { root, opened, row, press } = table();
    openEditorFromCell(root);
    press("link", "dblclick");
    press("plain", "dblclick");
    expect(opened).not.toHaveBeenCalled();
    expect(row).toHaveBeenCalledTimes(2);
  });

  it("stops when asked", () => {
    const { root, opened, press } = table();
    openEditorFromCell(root)();
    press("padding", "dblclick");
    expect(opened).not.toHaveBeenCalled();
  });
});
