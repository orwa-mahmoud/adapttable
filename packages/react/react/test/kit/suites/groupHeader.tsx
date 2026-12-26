import {
  collectConformanceTests,
  type ConformanceTest,
} from "@adapttable/core/conformance";
import { type ColumnDef, type SelectionState } from "@adapttable/react";
import {
  defaultLabels,
  type GroupedFlatEntry,
} from "@adapttable/react/adapter";
import { fireEvent, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { expect, vi } from "vitest";

import { kitComponent, type ReactKitUnderTest } from "../kit";

/**
 * The shared `GroupHeader.test.tsx` suite: behaviour every React kit shows.
 *
 * @param kit - The kit under test.
 * @returns The tests, for the kit's runner to register.
 */
export function groupHeaderTests(
  kit: ReactKitUnderTest
): readonly ConformanceTest[] {
  const { render } = kit;
  const GroupHeaderCard = kitComponent(kit, "GroupHeaderCard");
  const GroupHeaderRow = kitComponent(kit, "GroupHeaderRow");
  const Frame =
    kit.TableBodyFrame ??
    (({ children }: { readonly children: ReactNode }) => (
      <table>
        <tbody>{children}</tbody>
      </table>
    ));
  return collectConformanceTests(({ describe, it }) => {
    interface Row {
      id: string;
      team: string;
      name: string;
    }

    type GroupEntry = Extract<GroupedFlatEntry<Row>, { kind: "group" }>;

    const LABEL_CELL = '[data-adapttable-part="group-cell"]';
    const CELL_TAG = "td";

    const COLUMNS: ColumnDef<Row>[] = [
      { key: "name", header: "Name" },
      { key: "team", header: "Team" },
    ];

    const GROUP_KEY = "group:team:Core";
    const LEAF_IDS = ["1", "2"] as const;

    const labels = defaultLabels;

    function makeGroupEntry(overrides: Partial<GroupEntry> = {}): GroupEntry {
      return {
        kind: "group",
        level: 0,
        groupBy: "team",
        path: ["s:Core"],
        key: GROUP_KEY,
        value: "Core",
        label: "Core",
        leafRows: [{ id: "1", team: "Core", name: "Ada" }],
        leafIds: LEAF_IDS,
        collapsed: false,
        ...overrides,
      };
    }

    function makeSelection(
      selectedIds: readonly string[],
      overrides: Partial<SelectionState> = {}
    ): SelectionState {
      const selected = new Set(selectedIds);
      return {
        selectedIds: selected,
        selectedCount: selectedIds.length,
        headerState: "none",
        isSelected: (id) => selected.has(id),
        toggle: vi.fn(),
        toggleAll: vi.fn(),
        toggleGroupLeaves: vi.fn(),
        clear: vi.fn(),
        replace: vi.fn(),
        visibleIds: [...LEAF_IDS, "3"],
        allMatching: false,
        selectAllMatching: vi.fn(),
        acrossPages: true,
        ...overrides,
      };
    }

    function renderRow(
      props: Partial<Parameters<typeof GroupHeaderRow<Row>>[0]> = {}
    ) {
      const onToggleCollapse = props.onToggleCollapse ?? vi.fn();
      render(
        <Frame>
          <GroupHeaderRow
            entry={makeGroupEntry()}
            columns={COLUMNS}
            leadingCells={0}
            showActions={false}
            getCellProps={() => ({})}
            selection={null}
            labels={labels}
            onToggleCollapse={onToggleCollapse}
            onShowMore={() => undefined}
            {...props}
          />
        </Frame>
      );
      return { onToggleCollapse };
    }

    describe(`GroupHeaderRow (${kit.name})`, () => {
      it("puts a subtotal in its own column's cell, not the label's", () => {
        // The defect this replaced: every aggregate lived inside one spanning cell
        // and was pushed to the row's end, which on a scrolling table is past the
        // right edge of what the user can see.
        renderRow({
          columns: COLUMNS,
          entry: makeGroupEntry({ aggregateCells: { team: <span>$99</span> } }),
        });
        const label = document.querySelector(LABEL_CELL);
        const cells = [...document.querySelectorAll(CELL_TAG)];
        const aggregate = document.querySelector(
          '[data-adapttable-part="group-aggregate"][data-column="team"]'
        );
        // The label spans the columns before it; the number sits in a later cell.
        expect(label).toHaveAttribute("colspan", "1");
        expect(aggregate).toHaveTextContent("$99");
        expect(label?.contains(aggregate ?? null)).toBe(false);
        expect(cells).toHaveLength(2);
      });

      it("renders label, count, and data-adapttable-part hooks", () => {
        renderRow({
          entry: makeGroupEntry({
            aggregateCells: { name: <span>agg</span> },
          }),
        });
        expect(
          document.querySelector('[data-adapttable-part="group-row"]')
        ).toBeInTheDocument();
        // The label cell keeps only the columns before the first aggregate — the
        // first column here — so every number after it has a cell of its own.
        expect(
          document.querySelector('[data-adapttable-part="group-cell"]')
        ).toHaveAttribute("colspan", "1");
        expect(screen.getByText("Core")).toHaveAttribute(
          "data-adapttable-part",
          "group-label"
        );
        expect(
          screen.getByText(labels.groupCount(LEAF_IDS.length))
        ).toHaveAttribute("data-adapttable-part", "group-count");
        expect(
          document.querySelector(
            '[data-adapttable-part="group-aggregate"][data-column="name"]'
          )
        ).toHaveTextContent("agg");
      });

      it("keeps the count on one line, unless its own style says so", () => {
        renderRow({ entry: makeGroupEntry() });
        const count = screen.getByText(labels.groupCount(LEAF_IDS.length));
        expect(count.parentElement).toHaveStyle({
          display: "contents",
          whiteSpace: "nowrap",
        });
        expect(count.style.whiteSpace).toBe("");
        expect(count.style.flexShrink).toBe("");
      });

      it("calls onToggleCollapse with the group key", () => {
        const { onToggleCollapse } = renderRow();
        fireEvent.click(
          document.querySelector('[data-adapttable-part="group-toggle"]')!
        );
        expect(onToggleCollapse).toHaveBeenCalledWith(GROUP_KEY);
      });

      it("uses expand aria-label when collapsed", () => {
        renderRow({ entry: makeGroupEntry({ collapsed: true }) });
        expect(
          screen.getByRole("button", { name: `${labels.expandGroup}: Core` })
        ).toHaveAttribute("aria-expanded", "false");
        expect(
          document.querySelector('[data-adapttable-part="group-row"]')
        ).toHaveAttribute("data-collapsed", "true");
      });

      it("uses collapse aria-label when expanded", () => {
        renderRow({ entry: makeGroupEntry({ collapsed: false }) });
        expect(
          screen.getByRole("button", { name: `${labels.collapseGroup}: Core` })
        ).toHaveAttribute("aria-expanded", "true");
      });

      it("omits the group checkbox without selection", () => {
        renderRow({ selection: null });
        expect(
          document.querySelector('[data-adapttable-part="group-select"]')
        ).toBeNull();
      });

      it("reflects all / some / none selection and toggles group leaves", () => {
        const none = makeSelection([]);
        render(
          <Frame>
            <GroupHeaderRow
              entry={makeGroupEntry()}
              columns={COLUMNS}
              leadingCells={0}
              showActions={false}
              getCellProps={() => ({})}
              selection={none}
              labels={labels}
              onToggleCollapse={vi.fn()}
              onShowMore={() => undefined}
            />
          </Frame>
        );
        const checkbox = screen.getByRole("checkbox", {
          name: `${labels.selectAll}: Core`,
        });
        expect(checkbox).not.toBeChecked();
        expect(checkbox).not.toBePartiallyChecked();
        fireEvent.click(checkbox);
        expect(none.toggleGroupLeaves).toHaveBeenCalledWith(LEAF_IDS);

        const all = makeSelection(LEAF_IDS);
        render(
          <Frame>
            <GroupHeaderRow
              entry={makeGroupEntry()}
              columns={COLUMNS}
              leadingCells={0}
              showActions={false}
              getCellProps={() => ({})}
              selection={all}
              labels={labels}
              onToggleCollapse={vi.fn()}
              onShowMore={() => undefined}
            />
          </Frame>
        );
        expect(
          screen.getAllByRole("checkbox", {
            name: `${labels.selectAll}: Core`,
          })[1]
        ).toBeChecked();

        const some = makeSelection(["1"]);
        render(
          <Frame>
            <GroupHeaderRow
              entry={makeGroupEntry()}
              columns={COLUMNS}
              leadingCells={0}
              showActions={false}
              getCellProps={() => ({})}
              selection={some}
              labels={labels}
              onToggleCollapse={vi.fn()}
              onShowMore={() => undefined}
            />
          </Frame>
        );
        expect(
          screen.getAllByRole("checkbox", {
            name: `${labels.selectAll}: Core`,
          })[2]
        ).toBePartiallyChecked();
      });
    });

    describe(`GroupHeaderCard (${kit.name})`, () => {
      it("renders the mobile group card with toggle and count", () => {
        const onToggleCollapse = vi.fn();
        const selection = makeSelection(LEAF_IDS);
        render(
          <GroupHeaderCard
            columns={COLUMNS}
            entry={makeGroupEntry({ collapsed: true })}
            selection={selection}
            labels={labels}
            onToggleCollapse={onToggleCollapse}
            onShowMore={() => undefined}
          />
        );
        expect(
          document.querySelector('[data-adapttable-part="group-card"]')
        ).toHaveAttribute("data-collapsed", "true");
        expect(screen.getByText("Core")).toBeInTheDocument();
        expect(
          screen.getByText(labels.groupCount(LEAF_IDS.length))
        ).toBeInTheDocument();
        fireEvent.click(
          screen.getByRole("button", { name: `${labels.expandGroup}: Core` })
        );
        expect(onToggleCollapse).toHaveBeenCalledWith(GROUP_KEY);
        fireEvent.click(
          screen.getByRole("checkbox", { name: `${labels.selectAll}: Core` })
        );
        expect(selection.toggleGroupLeaves).toHaveBeenCalledWith(LEAF_IDS);
      });
    });
  });
}
