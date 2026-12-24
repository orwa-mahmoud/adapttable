import {
  collectConformanceTests,
  type ConformanceTest,
} from "@adapttable/core/conformance";
import { type ColumnDef, type FilterDef } from "@adapttable/react";
import { defaultLabels } from "@adapttable/react/adapter";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { expect, vi } from "vitest";

import { kitComponent, type ReactKitUnderTest } from "../kit";

/**
 * The shared `inputMethodKeys.test.tsx` suite: Enter and Escape that belong to
 * a word an input method is composing, in every React kit.
 *
 * @param kit - The kit under test.
 * @returns The tests, for the kit's runner to register.
 */
export function inputMethodKeysTests(
  kit: ReactKitUnderTest
): readonly ConformanceTest[] {
  const { DataTable, render } = kit;
  const { filters, headerFilters, savedViews } = kit.features;
  return collectConformanceTests(({ describe, it }) => {
    interface Row {
      id: string;
      name: string;
    }
    const ROWS: Row[] = [{ id: "1", name: "Ada" }];
    const COLUMNS: ColumnDef<Row>[] = [{ key: "name", header: "Name" }];

    const NAME_FILTER: FilterDef<Row>[] = [
      { key: "name", type: "text", label: "Who" },
    ];

    /** Past a kit's closing animation, when a closed panel is gone. */
    const settled = () =>
      act(() => new Promise((resolve) => setTimeout(resolve, 300)));

    /** The text filter's box; some kits put the part on the element around it. */
    const filterInput = () =>
      document.querySelector<HTMLInputElement>(
        'input[data-adapttable-part="filter-input"], [data-adapttable-part="filter-input"] input'
      );

    describe(`keys of an input method (${kit.name})`, () => {
      it("renames a saved view on the Enter after the word is picked", () => {
        const SavedViewsPanel = kitComponent(kit, "SavedViewsPanel");
        const onRename = vi.fn();
        render(
          <SavedViewsPanel
            views={[{ name: "Mine", search: "t.q=a" }]}
            onApply={vi.fn()}
            onRename={onRename}
            onMove={vi.fn()}
            onSetDefault={vi.fn()}
            onRemove={vi.fn()}
          />
        );
        fireEvent.click(
          screen.getByRole("button", { name: "Rename view: Mine" })
        );
        const field = screen.getByDisplayValue("Mine");
        fireEvent.change(field, { target: { value: "東京" } });

        fireEvent.keyDown(field, { key: "Enter", isComposing: true });
        fireEvent.keyDown(field, { key: "Escape", isComposing: true });
        expect(onRename).not.toHaveBeenCalled();
        expect(field).toBeInTheDocument();

        fireEvent.keyDown(field, { key: "Enter" });
        expect(onRename).toHaveBeenCalledWith("Mine", "東京");
      });

      /** Press Escape while an input method composes a word in the field. */
      const dropWord = (field: HTMLElement) => {
        field.focus();
        fireEvent.compositionStart(field);
        fireEvent.keyDown(field, {
          key: "Escape",
          keyCode: 229,
          isComposing: true,
        });
      };

      const table = (extras: Partial<Parameters<typeof DataTable<Row>>[0]>) =>
        render(
          <DataTable<Row>
            data={ROWS}
            columns={COLUMNS}
            rowKey={(row) => row.id}
            urlSync={false}
            forceMobile={false}
            {...extras}
          />
        );

      const open = async (
        trigger: HTMLElement,
        input: () => HTMLInputElement | null
      ) => {
        fireEvent.click(trigger);
        return waitFor(() => {
          const field = input();
          expect(field).not.toBeNull();
          return field!;
        });
      };

      it("keeps the filters open when Escape drops the word", async () => {
        table({ features: [filters(NAME_FILTER)] });
        const trigger = screen.getByRole("button", { name: /filters/i });
        const field = await open(trigger, filterInput);

        dropWord(field);
        expect(trigger).not.toHaveFocus();
        expect(filterInput()).toBe(field);
      });

      it("keeps a header filter open when Escape drops the word", async () => {
        table({ features: [filters(NAME_FILTER), headerFilters()] });
        const part = document.querySelector<HTMLElement>(
          '[data-adapttable-part="filter-header-trigger"]'
        )!;
        const field = await open(
          part.querySelector("button") ?? part,
          filterInput
        );

        dropWord(field);
        await settled();
        expect(filterInput()).toBe(field);
      });

      it("keeps the saved views open when Escape drops the word", async () => {
        table({ features: [savedViews({ storageKey: "input-method" })] });
        const nameInput = () =>
          document.querySelector<HTMLInputElement>(
            `input[aria-label="${defaultLabels.viewName}"], [aria-label="${defaultLabels.viewName}"] input`
          );
        const field = await open(
          screen.getByRole("button", { name: defaultLabels.savedViews }),
          nameInput
        );

        dropWord(field);
        await settled();
        expect(nameInput()).toBe(field);
      });
    });
  });
}
