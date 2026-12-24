/**
 * A list `virtualize()` windows, beyond the flat table: groups, phone cards
 * several to a line, and a print. jsdom lays nothing out, so the tests give
 * the scroll box, the rows and the cards the sizes a browser would.
 */
import { extraRows } from "@adapttable/angular-unstyled/extra-rows";
import { grouping } from "@adapttable/angular-unstyled/grouping";
import { rowDetail } from "@adapttable/angular-unstyled/row-detail";
import { virtualize } from "@adapttable/angular-unstyled/virtualize";
import { Component } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  drawnIds,
  LONG,
  mountWindowHost,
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

describe("a windowed list", () => {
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
      await fixture.whenStable();
      expect(drawnIds(root)).toEqual(loaded);

      globalThis.dispatchEvent(new Event("afterprint"));
      await vi.waitFor(async () => {
        await fixture.whenStable();
        expect(drawnIds(root)).toEqual(windowed);
      });
    }
  );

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
