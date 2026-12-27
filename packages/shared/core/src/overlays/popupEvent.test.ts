import { afterEach, describe, expect, it } from "vitest";

import { isFromPopup } from "./popupEvent";

afterEach(() => {
  document.body.innerHTML = "";
});

function draw(html: string): (id: string) => HTMLElement {
  document.body.innerHTML = html;
  return (id) => document.getElementById(id)!;
}

describe("isFromPopup", () => {
  it.each([
    '<dialog open><p id="from">text</p></dialog>',
    '<div role="alertdialog"><p id="from">text</p></div>',
    '<ul role="menu"><li id="from">text</li></ul>',
    '<ul role="listbox"><li id="from">text</li></ul>',
  ])("tells a popup drawn inside the element: %s", (popup) => {
    const byId = draw(`<div id="cell">${popup}</div>`);
    expect(isFromPopup(byId("cell"), byId("from"))).toBe(true);
    // A drag of selected text starts at the text itself.
    expect(isFromPopup(byId("cell"), byId("from").firstChild)).toBe(true);
  });

  it("tells a popup drawn elsewhere on the page", () => {
    const byId = draw('<div id="cell"></div><p id="from">text</p>');
    expect(isFromPopup(byId("cell"), byId("from"))).toBe(true);
  });

  it("leaves an element its own events, in a dialog too", () => {
    const byId = draw(
      '<div role="dialog"><div id="cell"><p id="from">text</p></div></div>'
    );
    expect(isFromPopup(byId("cell"), byId("from"))).toBe(false);
    expect(isFromPopup(byId("cell"), byId("cell"))).toBe(false);
  });

  it("says no when the event names no elements", () => {
    expect(isFromPopup(undefined, undefined)).toBe(false);
  });
});
