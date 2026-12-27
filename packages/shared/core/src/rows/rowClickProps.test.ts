/**
 * A clickable row is a control, and a row full of controls is where that gets
 * difficult: the checkbox, the actions button and the link inside it each own
 * their own click, and the row must not steal any of them. Keyboard users get
 * one Tab stop for the whole list and arrow keys to move within it, which is
 * the listbox pattern rather than a table full of tab stops.
 */
import { afterEach, describe, expect, it, vi } from "vitest";

import { rowClickProps } from "./rowClickProps";

interface Row {
  id: string;
}

const ROW: Row = { id: "r1" };

function list(count: number): HTMLElement[] {
  const parent = document.createElement("div");
  const rows: HTMLElement[] = [];
  for (let index = 0; index < count; index++) {
    const el = document.createElement("div");
    el.dataset.adapttableRow = "";
    el.tabIndex = index === 0 ? 0 : -1;
    parent.append(el);
    rows.push(el);
  }
  document.body.append(parent);
  return rows;
}

function keyEvent(
  key: string,
  currentTarget: HTMLElement,
  target: EventTarget = currentTarget
) {
  return {
    key,
    target,
    currentTarget,
    preventDefault: vi.fn(),
  } as unknown as KeyboardEvent & { currentTarget: HTMLElement };
}

describe("rowClickProps", () => {
  it("returns nothing when the host wired no activation", () => {
    expect(rowClickProps(ROW, undefined)).toBeUndefined();
  });

  it("makes only the first row a Tab stop when the index is known", () => {
    expect(rowClickProps(ROW, vi.fn(), 0)?.tabIndex).toBe(0);
    expect(rowClickProps(ROW, vi.fn(), 3)?.tabIndex).toBe(-1);
    // No index: nothing is roving, so every row stays reachable.
    expect(rowClickProps(ROW, vi.fn())?.tabIndex).toBe(0);
  });

  it("marks the element as a navigation stop and shows a pointer", () => {
    const props = rowClickProps(ROW, vi.fn());
    expect(props?.["data-adapttable-row"]).toBe("");
    expect(props?.style).toEqual({ cursor: "pointer" });
  });

  it("activates on a click in the row's own space", () => {
    const onRowClick = vi.fn();
    const props = rowClickProps(ROW, onRowClick);
    const cell = document.createElement("td");
    props?.onClick({ target: cell } as never);
    expect(onRowClick).toHaveBeenCalledWith(ROW);
  });

  it("leaves an interactive child's click to the child", () => {
    const onRowClick = vi.fn();
    const props = rowClickProps(ROW, onRowClick);
    for (const html of [
      "<button>Edit</button>",
      "<a href='#x'>Open</a>",
      "<input type='checkbox' />",
      "<span role='checkbox'></span>",
      "<label><span>Pick</span></label>",
      "<summary><span>More</span></summary>",
      "<div contenteditable='true'><b>Note</b></div>",
      "<span role='switch'></span>",
      "<span role='combobox'></span>",
      "<span role='option'></span>",
      "<span role='menuitem'></span>",
    ]) {
      const holder = document.createElement("div");
      holder.innerHTML = html;
      const inner =
        holder.firstElementChild?.lastElementChild ?? holder.firstElementChild;
      props?.onClick({ target: inner } as never);
    }
    expect(onRowClick).not.toHaveBeenCalled();
  });

  it.each([
    ["is an option of a list", "<div role='option' data-row><b>Ada</b></div>"],
    [
      "sits in a document being edited",
      "<div contenteditable='true'><div data-row><b>Ada</b></div></div>",
    ],
  ])("activates a row that %s", (_, html) => {
    const onRowClick = vi.fn();
    const holder = document.createElement("div");
    holder.innerHTML = html;
    rowClickProps(ROW, onRowClick)?.onClick({
      target: holder.querySelector("b"),
      currentTarget: holder.querySelector("[data-row]"),
    } as never);
    expect(onRowClick).toHaveBeenCalledExactlyOnceWith(ROW);
  });

  it("leaves a click in a menu drawn outside the row to the menu", () => {
    const onRowClick = vi.fn();
    const row = document.createElement("div");
    const entry = document.createElement("span");
    entry.setAttribute("role", "menuitem");
    rowClickProps(ROW, onRowClick)?.onClick({
      target: entry,
      currentTarget: row,
    } as never);
    expect(onRowClick).not.toHaveBeenCalled();
  });

  it("leaves a click on the text of an overlay drawn outside the row to it", () => {
    const onRowClick = vi.fn();
    const [row] = list(1);
    const overlay = document.createElement("div");
    overlay.innerHTML = "<p>Details</p>";
    document.body.append(overlay);
    rowClickProps(ROW, onRowClick)?.onClick({
      target: overlay.querySelector("p"),
      currentTarget: row,
    } as never);
    expect(onRowClick).not.toHaveBeenCalled();
  });

  it("activates a row inside a dialog, and leaves a dialog inside the row alone", () => {
    const onRowClick = vi.fn();
    const holder = document.createElement("div");
    holder.innerHTML =
      "<div role='dialog'><div data-row><b>Ada</b><dialog open><p>Details</p></dialog></div></div>";
    const currentTarget = holder.querySelector("[data-row]");
    const props = rowClickProps(ROW, onRowClick);
    props?.onClick({
      target: holder.querySelector("p"),
      currentTarget,
    } as never);
    expect(onRowClick).not.toHaveBeenCalled();
    props?.onClick({
      target: holder.querySelector("b"),
      currentTarget,
    } as never);
    expect(onRowClick).toHaveBeenCalledExactlyOnceWith(ROW);
  });

  it("leaves a click on the text of a popup to the popup", () => {
    const onRowClick = vi.fn();
    const page = document.createElement("div");
    page.innerHTML =
      "<div id='row'><div role='alertdialog'><p>Move the row?</p></div></div><p>Details</p>";
    document.body.append(page);
    for (const target of page.querySelectorAll("p")) {
      rowClickProps(ROW, onRowClick)?.onClick({
        target,
        currentTarget: page.querySelector("#row"),
      } as never);
    }
    page.remove();
    expect(onRowClick).not.toHaveBeenCalled();
  });

  it("activates on Enter and Space, and on nothing else", () => {
    const onRowClick = vi.fn();
    const props = rowClickProps(ROW, onRowClick);
    const el = document.createElement("div");
    for (const key of ["Enter", " "]) {
      const event = keyEvent(key, el);
      props?.onKeyDown(event);
      expect(event.preventDefault).toHaveBeenCalled();
    }
    expect(onRowClick).toHaveBeenCalledTimes(2);
    props?.onKeyDown(keyEvent("x", el));
    expect(onRowClick).toHaveBeenCalledTimes(2);
  });

  it("ignores a key pressed inside a child control", () => {
    const onRowClick = vi.fn();
    const props = rowClickProps(ROW, onRowClick);
    const el = document.createElement("div");
    const button = document.createElement("button");
    props?.onKeyDown(keyEvent("Enter", el, button));
    expect(onRowClick).not.toHaveBeenCalled();
  });

  it("moves focus and the tab stop with the arrow keys", () => {
    const rows = list(3);
    const props = rowClickProps(ROW, vi.fn(), 0);
    props?.onKeyDown(keyEvent("ArrowDown", rows[0]!));
    expect(document.activeElement).toBe(rows[1]);
    expect(rows[0]?.tabIndex).toBe(-1);
    expect(rows[1]?.tabIndex).toBe(0);

    props?.onKeyDown(keyEvent("ArrowUp", rows[1]!));
    expect(document.activeElement).toBe(rows[0]);
    expect(rows[0]?.tabIndex).toBe(0);
  });

  it("stops at the ends rather than wrapping around", () => {
    const rows = list(2);
    const props = rowClickProps(ROW, vi.fn(), 0);
    rows[0]?.focus();
    props?.onKeyDown(keyEvent("ArrowUp", rows[0]!));
    expect(document.activeElement).toBe(rows[0]);
    rows[1]?.focus();
    props?.onKeyDown(keyEvent("ArrowDown", rows[1]!));
    expect(document.activeElement).toBe(rows[1]);
  });

  it("does nothing for a stop that is no longer among its siblings' stops", () => {
    const rows = list(2);
    delete rows[0]!.dataset.adapttableRow;
    const props = rowClickProps(ROW, vi.fn(), 0);
    rows[0]!.focus();
    props?.onKeyDown(keyEvent("ArrowDown", rows[0]!));
    expect(rows[1]?.tabIndex).toBe(-1);
  });

  it("does nothing for a row with no parent to walk", () => {
    const orphan = document.createElement("div");
    const props = rowClickProps(ROW, vi.fn(), 0);
    expect(() => props?.onKeyDown(keyEvent("ArrowDown", orphan))).not.toThrow();
  });

  describe("cards laid out several to a line", () => {
    const WIDTH = 300;
    const HEIGHT = 120;

    afterEach(() => {
      vi.restoreAllMocks();
    });

    /**
     * Seven cards, three to a line, with the boxes a grid would give them.
     * Right to left, the first card of a line sits at the right.
     */
    function grid(dir: "ltr" | "rtl" = "ltr"): HTMLElement[] {
      const cards = list(7);
      const parent = cards[0]!.parentElement;
      const real = globalThis.getComputedStyle;
      vi.spyOn(globalThis, "getComputedStyle").mockImplementation((target) =>
        Object.is(target, parent)
          ? ({ direction: dir } as CSSStyleDeclaration)
          : real(target)
      );
      for (const [index, card] of cards.entries()) {
        const column = index % 3;
        const left = (dir === "rtl" ? 2 - column : column) * WIDTH;
        const top = Math.floor(index / 3) * HEIGHT;
        card.getBoundingClientRect = () =>
          ({
            top,
            left,
            width: WIDTH,
            height: HEIGHT,
            right: left + WIDTH,
            bottom: top + HEIGHT,
          }) as DOMRect;
      }
      return cards;
    }

    const press = (key: string, from: HTMLElement) => {
      const event = keyEvent(key, from);
      rowClickProps(ROW, vi.fn(), 0)?.onKeyDown(event);
      return event;
    };

    it("moves Down and Up to the card above or below, not the next one", () => {
      const cards = grid();
      press("ArrowDown", cards[1]!);
      expect(document.activeElement).toBe(cards[4]);
      expect(cards[1]?.tabIndex).toBe(-1);
      expect(cards[4]?.tabIndex).toBe(0);
      press("ArrowUp", cards[4]!);
      expect(document.activeElement).toBe(cards[1]);
    });

    it("moves to the nearest card of a shorter last line, and stops there", () => {
      const cards = grid();
      press("ArrowDown", cards[4]!);
      expect(document.activeElement).toBe(cards[6]);
      press("ArrowDown", cards[6]!);
      expect(document.activeElement).toBe(cards[6]);
      press("ArrowUp", cards[6]!);
      expect(document.activeElement).toBe(cards[3]);
    });

    it("steps Left and Right in reading order, across the end of a line", () => {
      const cards = grid();
      const right = press("ArrowRight", cards[2]!);
      expect(document.activeElement).toBe(cards[3]);
      expect(right.preventDefault).toHaveBeenCalled();
      press("ArrowLeft", cards[3]!);
      expect(document.activeElement).toBe(cards[2]);
    });

    it("leaves Left alone on the first card and Right on the last", () => {
      const cards = grid();
      cards[0]!.focus();
      const left = press("ArrowLeft", cards[0]!);
      expect(document.activeElement).toBe(cards[0]);
      expect(left.preventDefault).not.toHaveBeenCalled();
      cards[6]!.focus();
      const right = press("ArrowRight", cards[6]!);
      expect(document.activeElement).toBe(cards[6]);
      expect(right.preventDefault).not.toHaveBeenCalled();
    });

    it("leaves an arrow held with Alt, Ctrl or Cmd to the browser", () => {
      const cards = grid();
      const props = rowClickProps(ROW, vi.fn());
      for (const held of ["altKey", "ctrlKey", "metaKey"] as const) {
        for (const key of ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"]) {
          const event = Object.assign(keyEvent(key, cards[4]!), {
            [held]: true,
          });
          props?.onKeyDown(event);
          expect(event.preventDefault).not.toHaveBeenCalled();
        }
      }
    });

    it("swaps Left and Right in a right-to-left list, and keeps Down on screen", () => {
      const cards = grid("rtl");
      press("ArrowLeft", cards[0]!);
      expect(document.activeElement).toBe(cards[1]);
      press("ArrowRight", cards[1]!);
      expect(document.activeElement).toBe(cards[0]);
      press("ArrowDown", cards[0]!);
      expect(document.activeElement).toBe(cards[3]);
    });
  });

  it("leaves Left and Right to a table, which scrolls sideways with them", () => {
    const body = document.createElement("tbody");
    const table = document.createElement("table");
    table.append(body);
    document.body.append(table);
    const rows = [0, 1].map(() => {
      const row = document.createElement("tr");
      row.dataset.adapttableRow = "";
      row.tabIndex = -1;
      body.append(row);
      return row;
    });
    rows[0]!.focus();
    for (const key of ["ArrowRight", "ArrowLeft"]) {
      const event = keyEvent(key, rows[0]!);
      rowClickProps(ROW, vi.fn(), 0)?.onKeyDown(event);
      expect(event.preventDefault).not.toHaveBeenCalled();
      expect(document.activeElement).toBe(rows[0]);
    }
    const grid = document.createElement("div");
    grid.setAttribute("role", "row");
    grid.dataset.adapttableRow = "";
    const sibling = grid.cloneNode() as HTMLElement;
    const group = document.createElement("div");
    group.append(grid, sibling);
    document.body.append(group);
    const event = keyEvent("ArrowRight", grid);
    rowClickProps(ROW, vi.fn(), 0)?.onKeyDown(event);
    expect(event.preventDefault).not.toHaveBeenCalled();
  });
});
