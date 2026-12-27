import {
  collectConformanceTests,
  type ConformanceTest,
} from "@adapttable/core/conformance";
import { type ColumnDef } from "@adapttable/react";
import { act, fireEvent, waitFor, within } from "@testing-library/react";
import { expect } from "vitest";

import type { ReactKitUnderTest } from "../kit";

/**
 * The shared `focusAfterRemoval.test.tsx` suite: where the keyboard goes when
 * the control it pressed is gone, in every React kit.
 *
 * @param kit - The kit under test.
 * @returns The tests, for the kit's runner to register.
 */
export function focusAfterRemovalTests(
  kit: ReactKitUnderTest
): readonly ConformanceTest[] {
  const { DataTable, render } = kit;
  const { selection, bulkActions, cards, filters } = kit.features;
  return collectConformanceTests(({ describe, it }) => {
    interface Row {
      id: string;
      name: string;
      team: string;
    }
    const ROWS: Row[] = [
      { id: "1", name: "Ada", team: "Core" },
      { id: "2", name: "Bea", team: "Core" },
    ];
    const COLUMNS: ColumnDef<Row>[] = [
      { key: "name", header: "Name" },
      { key: "team", header: "Team" },
    ];
    const LIVE = [selection(), cards()];
    const part = (name: string) =>
      document.querySelector<HTMLElement>(`[data-adapttable-part="${name}"]`);
    const focusIsInTheTable = () => {
      const focused = document.activeElement;
      return focused !== document.body && part("root")?.contains(focused);
    };
    const press = (control: HTMLElement) => {
      control.focus();
      fireEvent.click(control);
    };

    describe(`focus after a control is gone (${kit.name})`, () => {
      it("stays among the filter chips, then in the table", async () => {
        render(
          <DataTable<Row>
            data={ROWS}
            columns={COLUMNS}
            rowKey={(row) => row.id}
            urlSync={false}
            defaults={{ extra: { name: "a", team: "Core" } }}
            features={[
              filters([
                { key: "name", type: "text", label: "Name" },
                { key: "team", type: "text", label: "Team" },
              ]),
            ]}
          />
        );
        const chips = () => part("chips")!;
        const removes = () => [
          ...chips().querySelectorAll<HTMLElement>("button,[tabindex='0']"),
        ];
        press(removes()[0]!);
        await waitFor(() => {
          expect(chips()).toContainElement(
            document.activeElement as HTMLElement
          );
        });
        press(removes().at(-1)!);
        await waitFor(() => {
          expect(part("chips")).toBeNull();
          expect(focusIsInTheTable()).toBe(true);
        });
      });

      it("stays in the table when the selection bar clears itself", async () => {
        render(
          <DataTable<Row>
            data={ROWS}
            columns={COLUMNS}
            rowKey={(row) => row.id}
            urlSync={false}
            features={[
              selection({ defaultSelectedIds: ["1"] }),
              bulkActions([
                { key: "archive", label: "Archive", onClick: () => undefined },
              ]),
            ]}
          />
        );
        const clear = [
          ...part("bulk-bar")!.querySelectorAll<HTMLElement>("button"),
        ].find((button) => button.textContent.includes("Clear all"));
        press(clear!);
        await waitFor(() => {
          expect(part("bulk-bar")).toBeNull();
          expect(focusIsInTheTable()).toBe(true);
        });
      });

      it.each([
        ["table", false],
        ["cards", true],
      ] as const)(
        "goes to the row in its place when live data removes its row, on a %s",
        async (_, phone) => {
          const table = (rows: Row[]) => (
            <DataTable<Row>
              data={rows}
              columns={COLUMNS}
              rowKey={(row) => row.id}
              urlSync={false}
              forceMobile={phone}
              features={LIVE}
            />
          );
          const { rerender } = render(table(ROWS));
          const rowOf = (id: string) =>
            document.querySelector<HTMLElement>(`[data-row-id="${id}"]`)!;
          const boxOf = (id: string) => within(rowOf(id)).getByRole("checkbox");
          act(() => boxOf("1").focus());
          rerender(table(ROWS.slice(1)));
          await waitFor(() => {
            expect(boxOf("2")).toHaveFocus();
          });
          // The reader who went elsewhere is not called back.
          await act(async () => {
            boxOf("2").blur();
            await Promise.resolve();
          });
          rerender(table(ROWS.slice(0, 1)));
          expect(document.body).toHaveFocus();
        }
      );
    });
  });
}
