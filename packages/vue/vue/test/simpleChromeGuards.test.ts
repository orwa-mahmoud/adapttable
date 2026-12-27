import type { RowSlotKey } from "@adapttable/core/binding";
import { resolveLabels } from "@adapttable/core/locale";
import { describe, expect, expectTypeOf, it, vi } from "vitest";
import { h, isVNode } from "vue";

import {
  type ActionButtonSlots,
  BulkActionsChrome,
  type BulkActionsChromeProps,
  HistoryButtonsChrome,
  type HistoryButtonsChromeProps,
  PrintChrome,
} from "../src/actions/simpleChrome";
import {
  ExportChrome,
  type ExportChromeProps,
  ExportProgressChrome,
  type ExportProgressChromeProps,
} from "../src/export/exportChrome";
import { FilterChipsChrome } from "../src/filters/filterChipsChrome";
import { GROUP_ROW, type GroupRowDraw } from "../src/layout/groupRowSlot";

const labels = resolveLabels(undefined);
const missing = {} as unknown as ActionButtonSlots;
const toolbar = (
  slots: ActionButtonSlots,
  extra: Partial<HistoryButtonsChromeProps> = {}
): HistoryButtonsChromeProps => ({
  labels,
  slots,
  ...extra,
});

describe("simple action Chrome", () => {
  it("requires the kit's Button slot", () => {
    expect(() =>
      PrintChrome({ labels, dir: "ltr", onPrint: vi.fn(), slots: missing })
    ).toThrow("AdaptTable: PrintChrome requires the Button control slot.");
    expect(() => HistoryButtonsChrome(toolbar(missing))).toThrow(
      "AdaptTable: HistoryButtonsChrome requires the Button control slot."
    );
  });

  it.each([
    [
      "BulkActionsChrome requires the Button",
      () =>
        BulkActionsChrome({ slots: {} } as unknown as BulkActionsChromeProps),
    ],
    [
      "ExportChrome requires the Button",
      () => ExportChrome({ slots: {} } as unknown as ExportChromeProps),
    ],
    [
      "ExportProgressChrome requires the Surface",
      () =>
        ExportProgressChrome({
          slots: {},
        } as unknown as ExportProgressChromeProps),
    ],
    [
      "FilterChipsChrome requires the Clear",
      () =>
        FilterChipsChrome({
          chips: [{ key: "name", label: "Ada" }],
          slots: { Remove: () => null },
        } as unknown as Parameters<typeof FilterChipsChrome>[0]),
    ],
  ])("says which control a kit left out: %s", (says, draw) => {
    expect(draw).toThrow(`AdaptTable: ${says} control slot.`);
  });

  it("renders the print button and only the history buttons a host wires", () => {
    const Button = vi.fn<ActionButtonSlots["Button"]>(({ attrs, label }) =>
      h("button", attrs, label)
    );
    const print = PrintChrome({
      labels,
      dir: "ltr",
      onPrint: vi.fn(),
      slots: { Button },
    });
    expect(isVNode(print) && print.props?.["data-adapttable-part"]).toBe(
      "print-button"
    );
    expect(HistoryButtonsChrome(toolbar({ Button }))).toBeNull();
    Button.mockClear();
    HistoryButtonsChrome(
      toolbar({ Button }, { onUndo: vi.fn(), canUndo: false })
    );
    expect(Button).toHaveBeenCalledTimes(1);
    expect(Button.mock.calls[0]?.[0].attrs).toMatchObject({
      "data-adapttable-part": "undo-button",
      disabled: true,
    });
  });

  it("keeps one neutral group-row slot key for every row type", () => {
    expect(GROUP_ROW).toEqual({ id: "vue-unstyled-group-row" });
    expectTypeOf(GROUP_ROW).toEqualTypeOf<RowSlotKey<GroupRowDraw>>();
  });
});
