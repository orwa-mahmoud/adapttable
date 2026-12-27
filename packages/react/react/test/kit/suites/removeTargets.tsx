import {
  collectConformanceTests,
  type ConformanceTest,
} from "@adapttable/core/conformance";
import type { ColumnDef } from "@adapttable/react";
import { defaultLabels } from "@adapttable/react/adapter";
import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { expect } from "vitest";

import type { ReactKitUnderTest } from "../kit";
import { expectPressArea } from "../pressArea";

const POINTER = { minWidth: "24px", minHeight: "24px" };
const TOUCH = { minWidth: "44px", minHeight: "44px" };

/**
 * The shared `removeTargets.test.tsx` suite: the buttons that remove a filter
 * or delete a saved view are large enough to hit, with a pointer and with a
 * finger, in every React kit.
 *
 * @param kit - The kit under test.
 * @param hostStyled - Whether a filter chip's button takes its size from the
 *   host's class, so its glyph carries the 24 px.
 * @param clips - Whether the library's icon button clips what overflows it.
 * @returns The tests, for the kit's runner to register.
 */
export function removeTargetsTests(
  kit: ReactKitUnderTest,
  {
    hostStyled = false,
    clips = false,
  }: { readonly hostStyled?: boolean; readonly clips?: boolean } = {}
): readonly ConformanceTest[] {
  const { DataTable, render } = kit;
  const { filters, savedViews } = kit.features;
  return collectConformanceTests(({ describe, it }) => {
    interface Row {
      id: string;
      name: string;
    }
    const ROWS: Row[] = [{ id: "1", name: "Ada" }];
    const COLUMNS: ColumnDef<Row>[] = [{ key: "name", header: "Name" }];
    const part = (name: string) =>
      document.querySelector<HTMLElement>(`[data-adapttable-part="${name}"]`);

    const mountFiltered = (mobile: boolean) =>
      render(
        <DataTable<Row>
          data={ROWS}
          columns={COLUMNS}
          rowKey={(row) => row.id}
          urlSync={false}
          forceMobile={mobile}
          defaults={{ extra: { name: "Ada" } }}
          features={[filters([{ key: "name", type: "text", label: "Name" }])]}
        />
      );
    const removeFilter = () =>
      screen.getByRole("button", { name: /^Remove filter: / });

    async function openViews(mobile: boolean): Promise<HTMLElement> {
      const kept = JSON.stringify([{ name: "Mine", search: "q=Ada" }]);
      render(
        <DataTable<Row>
          data={ROWS}
          columns={COLUMNS}
          rowKey={(row) => row.id}
          urlSync={false}
          forceMobile={mobile}
          features={[
            savedViews({
              storageKey: "views",
              storage: {
                getItem: () => kept,
                setItem: () => undefined,
                removeItem: () => undefined,
              },
            }),
          ]}
        />
      );
      fireEvent.click(part("views-button")!);
      return waitFor(() => {
        const remove = part("views-delete");
        expect(remove).not.toBeNull();
        return remove!;
      });
    }

    describe(`remove buttons (${kit.name})`, () => {
      it("gives a filter chip's button a pointer's 24 px on the desktop", () => {
        mountFiltered(false);
        if (hostStyled) expectPressArea(removeFilter());
        else expect(removeFilter()).toHaveStyle(POINTER);
      });

      it("gives a filter chip's button and Clear all 44 px on a phone", () => {
        mountFiltered(true);
        expect(removeFilter()).toHaveStyle(TOUCH);
        expect(
          within(part("chips")!).getByRole("button", {
            name: defaultLabels.clearAll,
          })
        ).toHaveStyle(TOUCH);
      });

      it("gives a saved view's delete button 24 px on the desktop", async () => {
        expectPressArea(await openViews(false), { clips });
      });

      it("gives a saved view's delete button 44 px on a phone", async () => {
        expect(await openViews(true)).toHaveStyle(TOUCH);
      });
    });
  });
}
