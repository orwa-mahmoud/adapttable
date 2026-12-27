/**
 * A row the keyboard asks for before the automatic window's code arrives.
 * jsdom lays nothing out, so the test gives the scroll box and the rows the
 * sizes a browser would.
 */
import { cellNavigation } from "@adapttable/angular-unstyled/cell-navigation";
import { DEFAULT_ROW_SIZE_PX } from "@adapttable/core/binding";
import { TestBed } from "@angular/core/testing";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  drawnIds,
  firstScreenful,
  LONG,
  mountWindowHost,
  windowLongTables,
} from "../../test/defaultWindow";
import type * as WindowLoader from "./windowLoader";

const loader = vi.hoisted(() => {
  let open: () => void = () => undefined;
  const opened = new Promise<void>((resolve) => {
    open = resolve;
  });
  return {
    opened,
    open: () => {
      open();
    },
  };
});
vi.mock("./windowLoader", async (importOriginal) => {
  const actual = await importOriginal<typeof WindowLoader>();
  return {
    virtualize: () => loader.opened.then(() => actual.virtualize()),
  };
});

/** The scroll box's height. */
const BOX_HEIGHT = 200;

const restore: (() => void)[] = [];

function stub(target: object, name: string, descriptor: PropertyDescriptor) {
  const previous = Object.getOwnPropertyDescriptor(target, name);
  Object.defineProperty(target, name, { configurable: true, ...descriptor });
  restore.push(() => {
    if (previous) Object.defineProperty(target, name, previous);
    else Reflect.deleteProperty(target, name);
  });
}

function part(element: Element): string | null {
  return element.getAttribute("data-adapttable-part");
}

/** The scroll box's height, a row's estimated height, and nothing else's. */
function heightOf(element: Element): number {
  if (part(element) === "scroll-box") return BOX_HEIGHT;
  return part(element) === "row" ? DEFAULT_ROW_SIZE_PX : 0;
}

describe("a row asked for while the window is still loading", () => {
  let measured: () => void;

  beforeEach(() => {
    measured = windowLongTables();
  });

  afterEach(() => {
    measured();
    while (restore.length > 0) restore.pop()!();
    TestBed.resetTestingModule();
    document.body.replaceChildren();
  });

  it("waits for the window, then scrolls to the row and focuses its cell", async () => {
    let scrollTop = 0;
    stub(HTMLElement.prototype, "offsetHeight", {
      get(this: HTMLElement) {
        return heightOf(this);
      },
    });
    stub(Element.prototype, "getBoundingClientRect", {
      value(this: Element) {
        const height = heightOf(this);
        return { top: 0, left: 0, width: 0, height, bottom: height, right: 0 };
      },
    });
    stub(Element.prototype, "scrollHeight", {
      get() {
        return LONG * DEFAULT_ROW_SIZE_PX;
      },
    });
    stub(Element.prototype, "clientHeight", {
      get() {
        return BOX_HEIGHT;
      },
    });
    stub(Element.prototype, "scrollTop", {
      get() {
        return scrollTop;
      },
    });
    stub(Element.prototype, "scrollTo", {
      value(this: Element, options: ScrollToOptions) {
        scrollTop = options.top ?? scrollTop;
        this.dispatchEvent(new Event("scroll"));
      },
    });

    const fixture = mountWindowHost((host) => {
      host.maxHeight.set(BOX_HEIGHT);
      host.features.set([cellNavigation()]);
    });
    await fixture.whenStable();
    const root = fixture.nativeElement as HTMLElement;
    const first = firstScreenful(LONG, "desktop", BOX_HEIGHT);
    expect(drawnIds(root)).toEqual(first.ids);

    const cell = root.querySelector<HTMLElement>('[data-grid-cell="0:0"]')!;
    cell.focus();
    cell.dispatchEvent(
      new KeyboardEvent("keydown", { key: "End", ctrlKey: true, bubbles: true })
    );
    await fixture.whenStable();
    // Nothing can scroll to the last row yet: the first screenful stays.
    expect(scrollTop).toBe(0);
    expect(drawnIds(root)).toEqual(first.ids);

    loader.open();
    await vi.waitFor(async () => {
      await fixture.whenStable();
      expect(scrollTop).toBeGreaterThan(0);
      expect(drawnIds(root)).toContain(String(LONG - 1));
      expect(document.activeElement?.getAttribute("data-grid-cell")).toBe(
        `${String(LONG - 1)}:1`
      );
    });
  });
});
