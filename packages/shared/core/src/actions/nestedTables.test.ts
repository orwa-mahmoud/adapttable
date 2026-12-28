/**
 * A page holds two tables, and a row of the first holds a third. Each key and
 * press is answered by one of them.
 */
import { afterEach, beforeEach, expect, it, vi } from "vitest";

import { watchOverlayDismiss } from "../filters/headerFilterOverlay";
import {
  createFindShortcutScope,
  listenForFindShortcut,
} from "../find/findBar";
import { rowClickProps } from "../rows/rowClickProps";
import { createContextMenuOpenController } from "./contextMenuOpenController";
import { listenForShortcuts } from "./shortcuts";

const ROOT = 'data-adapttable-part="root"';
const stops: (() => void)[] = [];

beforeEach(() => {
  document.body.innerHTML = `
    <div ${ROOT} id="outer">
      <div data-adapttable-part="card" data-row-id="1">
        <button id="own"></button>
        <div ${ROOT} id="inner">
          <div data-adapttable-part="row" data-row-id="1">
            <span id="nested" tabindex="0"></span>
          </div>
        </div>
      </div>
    </div>
    <div ${ROOT} id="second"><button id="beside"></button></div>
    <button id="away"></button>`;
});
afterEach(() => {
  for (const stop of stops.splice(0)) stop();
  document.body.innerHTML = "";
});

const el = (id: string) => document.getElementById(id)!;
const press = (id: string, key: string) =>
  el(id).dispatchEvent(
    new KeyboardEvent("keydown", {
      key,
      ctrlKey: true,
      bubbles: true,
      cancelable: true,
      composed: true,
    })
  );

function finder(id: string) {
  const open = vi.fn();
  const root = () => document.getElementById(id);
  const scope = createFindShortcutScope({
    contains: (target) =>
      target instanceof Node && root()?.contains(target) === true,
    root,
    openBar: open,
  });
  stops.push(listenForFindShortcut(document, scope));
  return open;
}

function palette(id: string) {
  const open = vi.fn();
  stops.push(
    listenForShortcuts(
      document,
      [{ chord: "Mod+K", command: "open" }],
      open,
      () => document.getElementById(id)
    )
  );
  return open;
}

it("opens the find bar of the table the key was pressed in", () => {
  const outer = finder("outer");
  const inner = finder("inner");
  press("nested", "f");
  expect([outer.mock.calls.length, inner.mock.calls.length]).toEqual([0, 1]);
  press("own", "f");
  expect([outer.mock.calls.length, inner.mock.calls.length]).toEqual([1, 1]);
});

it("leaves a nested table without a find bar to the one around it", () => {
  const outer = finder("outer");
  press("nested", "f");
  expect(outer).toHaveBeenCalledOnce();
});

it("opens one palette: the focused table's, else the page's first", () => {
  const outer = palette("outer");
  const inner = palette("inner");
  const second = palette("second");
  const counts = () => [outer, inner, second].map((fn) => fn.mock.calls.length);
  press("nested", "k");
  expect(counts()).toEqual([0, 1, 0]);
  press("beside", "k");
  expect(counts()).toEqual([0, 1, 1]);
  press("own", "k");
  expect(counts()).toEqual([1, 1, 1]);
  press("away", "k");
  expect(counts()).toEqual([2, 1, 1]);
});

it("leaves a key pressed in a panel elsewhere on the page to that panel", () => {
  document.body.innerHTML = `
    <div role="dialog"><div id="outer" data-adapttable-part="root"></div>
      <button id="beside"></button></div>
    <div role="dialog"><input id="panel" /></div>
    <div role="dialog" id="filters">
      <form data-adapttable-part="filters-form"></form></div>`;
  const open = palette("outer");
  press("panel", "k");
  expect(open).not.toHaveBeenCalled();
  // The dialog that holds the table is the table's own surroundings.
  press("beside", "k");
  expect(open).toHaveBeenCalledOnce();
  // A table's own panel is drawn elsewhere on the page too.
  press("filters", "k");
  expect(open).toHaveBeenCalledTimes(2);
});

it("opens no menu and presses no row for what happens in a nested table", () => {
  const menu = createContextMenuOpenController<string>({ enabled: true });
  const region = menu.regionHandlers((id) => id);
  const rightClick = (id: string) => ({
    target: el(id),
    currentTarget: el("outer"),
    clientX: 1,
    clientY: 1,
    preventDefault: vi.fn(),
  });
  region.onContextMenu(rightClick("nested"));
  expect(menu.getSnapshot().open).toBeNull();
  const pressed = vi.fn();
  const card = document.querySelector<HTMLElement>(
    '[data-adapttable-part="card"]'
  )!;
  const props = rowClickProps("row", pressed)!;
  card.addEventListener("click", (event) => {
    props.onClick(event as unknown as Parameters<typeof props.onClick>[0]);
  });
  el("nested").click();
  expect(pressed).not.toHaveBeenCalled();
  card.click();
  expect(pressed).toHaveBeenCalledOnce();
});

it("keeps an overlay in a shadow root open for a press inside it", async () => {
  const shadow = el("away").parentElement!.appendChild(
    document.createElement("section")
  );
  shadow.attachShadow({ mode: "open" }).innerHTML =
    "<div class='panel'><b></b></div><i></i>";
  const dismiss = vi.fn();
  stops.push(watchOverlayDismiss(document, ".panel", dismiss));
  await Promise.resolve();
  const down = (tag: string) =>
    shadow
      .shadowRoot!.querySelector(tag)!
      .dispatchEvent(
        new MouseEvent("mousedown", { bubbles: true, composed: true })
      );
  down("b");
  expect(dismiss).not.toHaveBeenCalled();
  down("i");
  expect(dismiss).toHaveBeenCalledOnce();
});
