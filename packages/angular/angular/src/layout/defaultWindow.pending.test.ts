/**
 * A table that windows by itself, from its first render to the moment the
 * window's code arrives. The code is held back until the last test lets it
 * through; jsdom lays nothing out, so that test gives the scroll box and the
 * rows the sizes a browser would.
 */
import { selection } from "@adapttable/angular-unstyled/selection";
import { DEFAULT_ROW_SIZE_PX } from "@adapttable/core/binding";
import { TestBed } from "@angular/core/testing";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  drawn,
  drawnIds,
  firstScreenful,
  LONG,
  mountWindowHost,
  spacerHeight,
  windowLongTables,
  windowRows,
} from "../../test/defaultWindow";
import { grouping } from "../features/grouping";
import type * as WindowLoader from "./windowLoader";

const loader = vi.hoisted(() => {
  let open: () => void = () => undefined;
  const opened = new Promise<void>((resolve) => {
    open = resolve;
  });
  return {
    requested: vi.fn(),
    opened,
    open: () => {
      open();
    },
  };
});
vi.mock("./windowLoader", async (importOriginal) => {
  const actual = await importOriginal<typeof WindowLoader>();
  return {
    virtualize: () => {
      loader.requested();
      return loader.opened.then(() => actual.virtualize());
    },
  };
});

const EVERY_ID = windowRows(LONG).map((row) => row.id);

/** The height the scroll box reports once the window measures it. */
const BOX_HEIGHT = 1500;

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

describe("a long table whose window is still loading", () => {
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

  it("leaves the host's choice, a short table, a paged table and a grouped table as they are", async () => {
    const declined = mountWindowHost((host) => {
      host.features.set([
        { id: "virtualize", apply: () => ({ virtualize: false }) },
      ]);
    });
    const short = mountWindowHost((host) => {
      host.data.set(windowRows(10));
    });
    const paged = mountWindowHost((host) => {
      host.paginationMode.set("paged");
    });
    const grouped = mountWindowHost((host) => {
      host.features.set([grouping("team")]);
    });
    const fixtures = [declined, short, paged, grouped];
    await Promise.all(fixtures.map((fixture) => fixture.whenStable()));
    for (const fixture of fixtures) {
      expect(
        spacerHeight(fixture.nativeElement as HTMLElement)
      ).toBeUndefined();
    }
    expect(drawnIds(declined.nativeElement as HTMLElement)).toEqual(EVERY_ID);
    expect(drawnIds(short.nativeElement as HTMLElement)).toEqual(
      windowRows(10).map((row) => row.id)
    );
    expect(drawnIds(paged.nativeElement as HTMLElement)).toEqual(EVERY_ID);
    expect(drawn(grouped.nativeElement as HTMLElement)).not.toHaveLength(0);
    expect(loader.requested).not.toHaveBeenCalled();
  });

  it("draws only the first screenful over a spacer, on a desktop and on a phone", async () => {
    const desktop = mountWindowHost();
    const phone = mountWindowHost((host) => {
      host.forceMobile.set(true);
    });
    await desktop.whenStable();
    await phone.whenStable();
    await vi.waitFor(() => {
      expect(loader.requested).toHaveBeenCalledOnce();
    });
    for (const [fixture, layout] of [
      [desktop, "desktop"],
      [phone, "mobile"],
    ] as const) {
      const root = fixture.nativeElement as HTMLElement;
      const first = firstScreenful(LONG, layout);
      expect(first.ids.length).toBeLessThan(LONG);
      expect(drawnIds(root)).toEqual(first.ids);
      expect(spacerHeight(root)).toBe(first.spacer);
      // No render before this one held more than the first screenful.
      expect(fixture.componentInstance.peak).toBe(first.ids.length);
    }
  });

  it("fills a scroll box given in pixels rather than the browser window", async () => {
    const fixture = mountWindowHost((host) => {
      host.maxHeight.set(200);
    });
    await fixture.whenStable();
    const root = fixture.nativeElement as HTMLElement;
    const first = firstScreenful(LONG, "desktop", 200);
    expect(first.ids.length).toBeLessThan(
      firstScreenful(LONG, "desktop").ids.length
    );
    expect(drawnIds(root)).toEqual(first.ids);
    expect(spacerHeight(root)).toBe(first.spacer);
  });

  it("draws every row for a print, and the first screenful again after it", async () => {
    const fixture = mountWindowHost();
    await fixture.whenStable();
    const root = fixture.nativeElement as HTMLElement;
    const first = firstScreenful(LONG, "desktop");
    expect(drawnIds(root)).toEqual(first.ids);

    globalThis.dispatchEvent(new Event("beforeprint"));
    expect(drawnIds(root)).toEqual(EVERY_ID);
    expect(spacerHeight(root)).toBeUndefined();

    globalThis.dispatchEvent(new Event("afterprint"));
    expect(drawnIds(root)).toEqual(first.ids);
    expect(spacerHeight(root)).toBe(first.spacer);
  });

  it("goes back to every row when the list falls under the row count", async () => {
    const fixture = mountWindowHost();
    await fixture.whenStable();
    const root = fixture.nativeElement as HTMLElement;
    expect(drawnIds(root)).toEqual(firstScreenful(LONG, "desktop").ids);
    const few = windowRows(10);
    fixture.componentInstance.data.set(few);
    await fixture.whenStable();
    expect(drawnIds(root)).toEqual(few.map((row) => row.id));
    expect(spacerHeight(root)).toBeUndefined();
  });

  it("hands over to the window without a drawn row leaving the table", async () => {
    const box = { scrollTop: 30 };
    const isBox = (element: Element): boolean => part(element) === "scroll-box";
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
    stub(Element.prototype, "scrollTop", {
      get(this: Element) {
        return isBox(this) ? box.scrollTop : 0;
      },
      set(this: Element, value: number) {
        if (isBox(this)) box.scrollTop = value;
      },
    });
    stub(Element.prototype, "scrollTo", {
      value(this: Element, options: ScrollToOptions) {
        if (isBox(this) && options.top !== undefined) {
          box.scrollTop = options.top;
        }
      },
    });

    const fixture = mountWindowHost((host) => {
      host.maxHeight.set(200);
      host.features.set([selection()]);
    });
    await fixture.whenStable();
    const root = fixture.nativeElement as HTMLElement;
    const first = firstScreenful(LONG, "desktop", 200);
    expect(drawnIds(root)).toEqual(first.ids);
    const scrollBox = root.querySelector<HTMLElement>(
      '[data-adapttable-part="scroll-box"]'
    )!;
    const row = drawn(root)[0]!;
    const checkbox = row.querySelector<HTMLInputElement>(
      '[data-adapttable-part="checkbox"]'
    )!;
    checkbox.click();
    checkbox.focus();
    await fixture.whenStable();
    expect(row.getAttribute("aria-selected")).toBe("true");
    expect(document.activeElement).toBe(checkbox);

    loader.open();
    // The window's own slice fills the box, well past the first screenful.
    await vi.waitFor(async () => {
      await fixture.whenStable();
      expect(drawn(root).length).toBeGreaterThan(first.ids.length + 4);
    });
    expect(drawn(root)[0]).toBe(row);
    expect(document.activeElement).toBe(checkbox);
    expect(row.getAttribute("aria-selected")).toBe("true");
    expect(root.querySelector('[data-adapttable-part="scroll-box"]')).toBe(
      scrollBox
    );
    expect(box.scrollTop).toBe(30);

    // The window follows the box, which a held first screenful cannot.
    box.scrollTop = 100 * DEFAULT_ROW_SIZE_PX;
    scrollBox.dispatchEvent(new Event("scroll"));
    await vi.waitFor(async () => {
      await fixture.whenStable();
      expect(drawnIds(root)).toContain("110");
      expect(drawnIds(root)).not.toContain("0");
    });
  });
});
