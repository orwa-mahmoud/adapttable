import {
  collectConformanceTests,
  type ConformanceTest,
} from "@adapttable/core/conformance";
import {
  aggregate,
  type ColumnDef,
  createMemoryAdapter,
  type UrlStateAdapter,
  useFrontendData,
  useGroupCollapseUrlState,
} from "@adapttable/react";
import { fireEvent, screen, waitFor } from "@testing-library/react";
import { useMemo } from "react";
import { expect } from "vitest";

import type { ReactKitUnderTest } from "../kit";

interface Row {
  id: string;
  team: string;
  status: string;
}

const ROWS: readonly Row[] = [
  { id: "1", team: "Core", status: "Open" },
  { id: "2", team: "Web", status: "Done" },
];

const COLUMNS: ColumnDef<Row>[] = [
  { key: "team", header: "Team", accessor: (row) => row.team },
  { key: "status", header: "Status", accessor: (row) => row.status },
];

const NO_EXTRAS = {};
const COUNTED = { groupAggregates: aggregate<Row>({ status: "count" }) };

/**
 * The shared grouping-panel suite: every kit's panel reorders its chips from
 * the keyboard, removes one from its own control, and leaves drag-only
 * targets out of the phone layout.
 *
 * @param kit - The kit under test.
 * @returns The tests, for the kit's runner to register.
 */
export function groupingPanelControlsTests(
  kit: ReactKitUnderTest
): readonly ConformanceTest[] {
  const { Table, render } = kit;
  const { cards, groupingPanel } = kit.features;
  return collectConformanceTests(({ describe, it }) => {
    function Harness({
      initial,
      mobile,
      extras = NO_EXTRAS,
    }: Readonly<{
      initial: readonly string[];
      mobile?: boolean;
      extras?: Partial<typeof COUNTED>;
    }>) {
      const urlAdapter = useMemo(() => createMemoryAdapter(""), []);
      const source = useFrontendData({
        data: ROWS,
        columns: COLUMNS,
        urlAdapter,
      });
      const features = useMemo(
        () => [cards(), groupingPanel<Row>(initial, extras)],
        [initial, extras]
      );
      return (
        <Table
          source={source}
          columns={COLUMNS}
          rowKey={(row: Row) => row.id}
          forceMobile={mobile}
          features={features}
        />
      );
    }

    /** The grouped columns, in chip order. */
    function grouped(): string[] {
      return [
        ...document.querySelectorAll('[data-adapttable-part="grouping-chip"]'),
      ].map((chip) =>
        chip.textContent?.includes("Team") === true ? "team" : "status"
      );
    }

    describe(`the ${kit.name} grouping panel`, () => {
      it("moves a chip with the arrow keys", () => {
        render(<Harness initial={["team", "status"]} />);
        expect(grouped()).toEqual(["team", "status"]);
        fireEvent.keyDown(
          screen.getByRole("button", { name: "Move Team grouping" }),
          { key: "ArrowRight" }
        );
        expect(grouped()).toEqual(["status", "team"]);
      });

      it("removes a chip from its own control", () => {
        render(<Harness initial={["team"]} />);
        fireEvent.click(
          screen.getByRole("button", { name: "Remove Team from grouping" })
        );
        expect(grouped()).toEqual([]);
      });

      it("spaces an aggregation by the reading direction, not by left and right", () => {
        render(<Harness initial={["team"]} extras={COUNTED} />);
        const items = document.querySelectorAll<HTMLElement>(
          '[data-adapttable-part="grouping-aggregation-item"]'
        );
        expect(items).toHaveLength(1);
        for (const item of items) {
          const space = getComputedStyle(item);
          expect(space.paddingLeft).toBe(space.paddingRight);
        }
      });

      it("leaves the drag-only targets out of the phone layout", () => {
        render(<Harness initial={["team"]} mobile />);
        expect(grouped()).toEqual(["team"]);
        expect(
          document.querySelector('[data-adapttable-part="grouping-drop-zone"]')
        ).toBeNull();
        expect(
          screen.getByRole("button", { name: "Remove Team from grouping" })
        ).toBeInTheDocument();
      });
    });

    function LinkedGroups({
      urlAdapter,
    }: Readonly<{ urlAdapter: UrlStateAdapter }>) {
      const groups = useGroupCollapseUrlState({ urlAdapter, urlKey: "people" });
      return (
        <Table<Row>
          data={ROWS}
          columns={COLUMNS}
          rowKey={(row) => row.id}
          urlSync={false}
          forceMobile={false}
          features={[groupingPanel<Row>("team", groups)]}
        />
      );
    }

    const folded = (urlAdapter: UrlStateAdapter) =>
      new URLSearchParams(urlAdapter.getSearch()).get("people.groupClosed");

    describe(`folded groups in the ${kit.name} link`, () => {
      it("writes a folded group to the URL and opens it folded again", async () => {
        const urlAdapter = createMemoryAdapter("");
        const first = render(<LinkedGroups urlAdapter={urlAdapter} />);
        expect(screen.queryByText("Open")).not.toBeNull();

        fireEvent.click(
          document.querySelector('[data-adapttable-part="group-toggle"]')!
        );
        await waitFor(() => {
          expect(folded(urlAdapter)).not.toBeNull();
        });
        expect(screen.queryByText("Open")).toBeNull();
        first.unmount();

        render(<LinkedGroups urlAdapter={urlAdapter} />);
        expect(screen.queryByText("Open")).toBeNull();
        expect(screen.queryByText("Done")).not.toBeNull();
      });
    });
  });
}
