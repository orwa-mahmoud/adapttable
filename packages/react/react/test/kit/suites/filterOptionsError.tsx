import {
  collectConformanceTests,
  type ConformanceTest,
} from "@adapttable/core/conformance";
import { type ColumnDef } from "@adapttable/react";
import { type FilterDef } from "@adapttable/react/adapter";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { expect, vi } from "vitest";

import type { ReactKitUnderTest } from "../kit";

/**
 * The shared `filterOptionsError.test.tsx` suite: what a filter says when its
 * choices do not load, in every React kit.
 *
 * @param kit - The kit under test.
 * @returns The tests, for the kit's runner to register.
 */
export function filterOptionsErrorTests(
  kit: ReactKitUnderTest
): readonly ConformanceTest[] {
  const { DataTable, render } = kit;
  const { filters, headerFilters } = kit.features;
  return collectConformanceTests(({ describe, it }) => {
    interface Row {
      id: string;
      city: string;
    }
    const ROWS: Row[] = [{ id: "1", city: "Oslo" }];
    const COLUMNS: ColumnDef<Row>[] = [{ key: "city", header: "City" }];
    const WORDS = "The choices did not load.";
    const CHOICES = ["select", "multiSelect"] as const;

    function People({
      type,
      options,
      inHeader = false,
    }: Readonly<{
      type: (typeof CHOICES)[number];
      options: FilterDef<Row>["options"];
      inHeader?: boolean;
    }>) {
      const city = filters<Row>([
        { key: "city", type, label: "City", options },
      ]);
      return (
        <DataTable<Row>
          data={ROWS}
          columns={COLUMNS}
          rowKey={(row) => row.id}
          urlSync={false}
          forceMobile={false}
          labels={{ errorMessage: WORDS }}
          features={inHeader ? [city, headerFilters()] : [city]}
        />
      );
    }
    const parts = (name: string) =>
      document.querySelectorAll<HTMLElement>(
        `[data-adapttable-part="${name}"]`
      );
    const offline = () => Promise.reject(new Error("offline"));
    const quietly = async (check: () => Promise<void>) => {
      const warn = vi
        .spyOn(console, "warn")
        .mockImplementation(() => undefined);
      try {
        await check();
      } finally {
        warn.mockRestore();
      }
    };

    describe(`a filter whose choices do not load (${kit.name})`, () => {
      for (const type of CHOICES) {
        it(`says so once at a ${type} in the panel`, () =>
          quietly(async () => {
            render(<People type={type} options={offline} />);
            fireEvent.click(parts("filters-button")[0]!);
            await waitFor(() => {
              expect(parts("filter-options-error")).toHaveLength(1);
            });
            const line = parts("filter-options-error")[0]!;
            expect(line).toHaveTextContent(WORDS);
            expect(screen.getAllByRole("status")).toContain(line);
          }));

        it(`says so at a ${type} in the header`, () =>
          quietly(async () => {
            render(<People type={type} options={offline} inHeader />);
            fireEvent.click(parts("filter-header-trigger")[0]!);
            await waitFor(() => {
              expect(parts("filter-options-error")).toHaveLength(1);
            });
            expect(parts("filter-options-error")[0]).toHaveTextContent(WORDS);
          }));
      }

      it.each(CHOICES)(
        "keeps the control of a %s as its choices arrive",
        async (type) => {
          let arrive = (): void => undefined;
          const options = () =>
            new Promise<{ value: string; label: string }[]>((resolve) => {
              arrive = () => {
                resolve([{ value: "Oslo", label: "Oslo" }]);
              };
            });
          render(<People type={type} options={options} />);
          fireEvent.click(parts("filters-button")[0]!);
          await waitFor(() => {
            expect(parts("filters-form")).toHaveLength(1);
          });
          const before = parts("filters-form")[0]!.querySelector(
            "select, button, input, [role=combobox]"
          );
          expect(before).not.toBeNull();
          await act(async () => {
            arrive();
            await Promise.resolve();
          });
          expect(before?.isConnected).toBe(true);
        }
      );

      it("says nothing when they load", async () => {
        const options = vi.fn(() =>
          Promise.resolve([{ value: "Oslo", label: "Oslo" }])
        );
        render(<People type="select" options={options} />);
        fireEvent.click(parts("filters-button")[0]!);
        await waitFor(() => {
          expect(parts("filters-form")).toHaveLength(1);
        });
        await waitFor(() => expect(options).toHaveBeenCalled());
        expect(parts("filter-options-error")).toHaveLength(0);
      });
    });
  });
}
