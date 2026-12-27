/**
 * A list `virtualize()` windows, beyond the flat table: groups, phone cards
 * several to a line, and a print. jsdom lays nothing out, so the tests give
 * the scroll box, the rows and the cards the sizes a browser would.
 */
import { cellNavigation } from "@adapttable/angular-unstyled/cell-navigation";
import { extraRows } from "@adapttable/angular-unstyled/extra-rows";
import { findInTable } from "@adapttable/angular-unstyled/find-in-table";
import { grouping } from "@adapttable/angular-unstyled/grouping";
import { pinnedSummaryRows } from "@adapttable/angular-unstyled/pinned-summary-rows";
import { rowDetail } from "@adapttable/angular-unstyled/row-detail";
import { tree } from "@adapttable/angular-unstyled/tree";
import { virtualize } from "@adapttable/angular-unstyled/virtualize";
import { Component } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  onTestFinished,
  vi,
} from "vitest";

import {
  drawn,
  drawnIds,
  LONG,
  mountWindowHost,
  type WindowRow,
  windowRows,
} from "../../test/defaultWindow";

@Component({ template: "Detail" })
class Detail {}

const LINE_HEIGHT = 40;
/** Room for three cards on a line. */
const LIST_WIDTH = 1000;
/** The scroll box's height, which a test may raise to draw more lines. */
let boxHeight = 200;

function heightOf(element: Element): number {
  if (element instanceof HTMLElement && element.style.maxHeight !== "")
    return boxHeight;
  return element.hasAttribute("data-adapttable-part") ? LINE_HEIGHT : 0;
}

beforeEach(() => {
  boxHeight = 200;
  vi.spyOn(HTMLElement.prototype, "offsetHeight", "get").mockImplementation(
    function (this: HTMLElement) {
      return heightOf(this);
    }
  );
  vi.spyOn(Element.prototype, "clientWidth", "get").mockReturnValue(LIST_WIDTH);
  vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(
    function (this: Element) {
      return new DOMRect(0, 0, LIST_WIDTH, heightOf(this));
    }
  );
});

afterEach(() => {
  vi.restoreAllMocks();
  TestBed.resetTestingModule();
  document.body.replaceChildren();
});

/** Element scrolling as a browser does it; jsdom has none. */
function browserScrolling(): void {
  const native = Object.getOwnPropertyDescriptor(Element.prototype, "scrollTo");
  Object.defineProperty(Element.prototype, "scrollTo", {
    configurable: true,
    value(this: Element, options: ScrollToOptions) {
      this.scrollTop = options.top ?? this.scrollTop;
      this.dispatchEvent(new Event("scroll"));
    },
  });
  onTestFinished(() => {
    if (native) Object.defineProperty(Element.prototype, "scrollTo", native);
    else Reflect.deleteProperty(Element.prototype, "scrollTo");
  });
  // Taller than any list here, so nothing stops a scroll short.
  vi.spyOn(Element.prototype, "scrollHeight", "get").mockReturnValue(1_000_000);
  vi.spyOn(Element.prototype, "clientHeight", "get").mockReturnValue(boxHeight);
}

describe("a windowed list", () => {
  it.each([
    { list: "phone cards", phone: true, features: [] },
    { list: "grouped phone cards", phone: true, features: [grouping("team")] },
    { list: "grouped rows", phone: false, features: [grouping("team")] },
  ])(
    "draws the match find is on, far down $list",
    async ({ phone, features }) => {
      browserScrolling();
      const fixture = mountWindowHost((host) => {
        host.maxHeight.set(boxHeight);
        host.forceMobile.set(phone);
        host.features.set([
          ...features,
          virtualize(),
          findInTable({ button: true }),
        ]);
      });
      const root = fixture.nativeElement as HTMLElement;
      const part = (name: string) =>
        root.querySelector<HTMLElement>(`[data-adapttable-part="${name}"]`);
      await vi.waitFor(async () => {
        await fixture.whenStable();
        expect(drawnIds(root).length).toBeGreaterThan(0);
      });
      expect(drawnIds(root)).not.toContain("150");

      part("find-button")!.click();
      await fixture.whenStable();
      const query = part("find-bar")!.querySelector("input")!;
      query.value = "150";
      query.dispatchEvent(new Event("input", { bubbles: true }));
      await vi.waitFor(async () => {
        await fixture.whenStable();
        expect(drawnIds(root)).toContain("150");
      });
      expect(drawnIds(root).length).toBeLessThan(LONG);
    }
  );

  it.each([
    { list: "cards", phone: true, features: [] },
    { list: "groups", phone: false, features: [grouping("team")] },
    { list: "group cards", phone: true, features: [grouping("team")] },
  ])(
    "prints every loaded row of its $list and windows them again after",
    async ({ phone, features }) => {
      const fixture = mountWindowHost((host) => {
        host.data.set(windowRows(2 * LONG));
        host.maxHeight.set(200);
        host.forceMobile.set(phone);
        host.features.set([...features, virtualize()]);
      });
      const root = fixture.nativeElement as HTMLElement;
      await vi.waitFor(async () => {
        await fixture.whenStable();
        expect(drawnIds(root).length).toBeGreaterThan(0);
        expect(drawnIds(root).length).toBeLessThan(LONG);
      });
      const windowed = drawnIds(root);
      // Groups hold every row; a flat list prints what it has loaded.
      const loaded = windowRows(features.length > 0 ? 2 * LONG : LONG).map(
        (row) => row.id
      );

      globalThis.dispatchEvent(new Event("beforeprint"));
      // `window.print()` reads the page as soon as its listeners return.
      expect(drawnIds(root)).toEqual(loaded);
      expect(drawn(root).at(-1)?.textContent).toContain(loaded.at(-1));
      await fixture.whenStable();
      expect(drawnIds(root)).toEqual(loaded);

      globalThis.dispatchEvent(new Event("afterprint"));
      await vi.waitFor(async () => {
        await fixture.whenStable();
        expect(drawnIds(root)).toEqual(windowed);
      });
    }
  );

  it.each([
    {
      list: "a tree",
      features: [
        tree<WindowRow>({
          getParentId: (row) => (row.id === "1" ? "0" : undefined),
          expandedIds: ["0"],
        }),
      ],
      headers: 0,
    },
    { list: "groups", features: [grouping("team")], headers: 1 },
  ])(
    "numbers the scrolled rows of $list among all of them",
    async ({ features, headers }) => {
      const fixture = mountWindowHost((host) => {
        host.maxHeight.set(200);
        host.features.set([...features, virtualize({ estimateRowSize: 40 })]);
      });
      const root = fixture.nativeElement as HTMLElement;
      await vi.waitFor(async () => {
        await fixture.whenStable();
        expect(drawnIds(root).length).toBeGreaterThan(0);
      });
      const box = root.querySelector<HTMLElement>(
        '[data-adapttable-part="scroll-box"]'
      )!;
      box.scrollTop = 100 * LINE_HEIGHT;
      box.dispatchEvent(new Event("scroll"));
      await vi.waitFor(async () => {
        await fixture.whenStable();
        expect(Number(drawnIds(root)[0])).toBeGreaterThan(50);
      });
      for (const row of drawn(root)) {
        const id = Number(row.dataset.rowId);
        expect(row.getAttribute("aria-rowindex")).toBe(String(id + 1));
        expect(row.dataset.index).toBe(String(id + headers));
      }
    }
  );

  it("gives a pinned total no address in the grid", async () => {
    const total = { id: "total", team: "All" };
    const fixture = mountWindowHost((host) => {
      host.data.set(windowRows(3));
      host.features.set([
        cellNavigation(),
        pinnedSummaryRows({ top: [total], bottom: [total] }),
      ]);
    });
    await fixture.whenStable();
    const root = fixture.nativeElement as HTMLElement;
    const summaries = root.querySelectorAll(
      '[data-adapttable-part^="pinned-summary"]'
    );
    expect(summaries).toHaveLength(2);
    for (const summary of summaries) {
      expect(summary.textContent).toContain("All");
      expect(summary.querySelector("[data-grid-cell]")).toBeNull();
    }
    expect(root.querySelectorAll('[data-grid-cell="0:0"]')).toHaveLength(1);
  });

  it("starts a line after a separator and gives an open card a line of its own", async () => {
    boxHeight = 800;
    const fixture = mountWindowHost((host) => {
      host.maxHeight.set(boxHeight);
      host.forceMobile.set(true);
      host.features.set([
        virtualize(),
        extraRows([{ kind: "separator", key: "cut", beforeRowId: "4" }]),
        rowDetail(Detail, { defaultExpandedRowIds: ["7"] }),
      ]);
    });
    const root = fixture.nativeElement as HTMLElement;
    const lineStarts = () =>
      [...root.querySelectorAll("[data-card-line]")].map((card) =>
        card.getAttribute("data-row-id")
      );
    // 0 1 2 | 3 | cut | 4 5 6 | 7 | 8 9 10
    await vi.waitFor(async () => {
      await fixture.whenStable();
      expect(lineStarts().slice(0, 5)).toEqual(["0", "3", "4", "7", "8"]);
    });
  });
});
