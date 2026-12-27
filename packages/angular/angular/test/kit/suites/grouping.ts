import { type AdaptTableFeature, type ColumnDef } from "@adapttable/angular";
import {
  collectConformanceTests,
  type ConformanceTest,
} from "@adapttable/core/conformance";
import { Component, computed, input } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { expect } from "vitest";

import { type AngularKitUnderTest, checkboxIn, isChecked } from "../kit";

/**
 * The shared `grouping.test.ts` suite: behaviour every Angular kit shows.
 *
 * @param kit - The kit under test.
 * @returns The tests, for the kit's runner to register.
 */
export function groupingTests(
  kit: AngularKitUnderTest
): readonly ConformanceTest[] {
  const { Table: AdaptDataTable, kitSelector } = kit;
  const { grouping, groupingPanel, virtualize, selection } = kit.features;
  return collectConformanceTests(({ describe, it, afterEach }) => {
    /**
     * Grouping through the each kit table — headers with counts and subtotals,
     * collapsing, dragging a column into the panel, and a windowed grouped body.
     */

    interface Task {
      id: string;
      title: string;
      team: string;
      points: number;
      status?: string;
    }

    const ROWS: Task[] = [
      { id: "1", title: "Ship", team: "Core", points: 3, status: "Open" },
      { id: "2", title: "Test", team: "Web", points: 5, status: "Open" },
      { id: "3", title: "Plan", team: "Core", points: 2, status: "Done" },
      { id: "4", title: "Fix", team: "Core", points: 4, status: "Open" },
      { id: "5", title: "Demo", team: "Web", points: 1, status: "Done" },
    ];

    const COLS: ColumnDef<Task>[] = [
      { key: "title", header: "Title", accessor: (r) => r.title },
      { key: "team", header: "Team", accessor: (r) => r.team },
      { key: "points", header: "Points", accessor: (r) => r.points },
    ];

    const sumPoints = (rows: readonly Task[]) => ({
      points: rows.reduce((total, row) => total + row.points, 0),
    });

    @Component({
      imports: [AdaptDataTable],
      template: `
        <adapt-data-table
          [data]="data()"
          [columns]="columns"
          [rowKey]="rowKey"
          [forceMobile]="mobile()"
          [dir]="direction()"
          [paginationMode]="paginationMode()"
          [maxHeight]="maxHeight()"
          [features]="shownFeatures()"
        />
      `,
    })
    class Host {
      readonly features = input<readonly AdaptTableFeature[]>([]);
      readonly data = input<readonly Task[]>(ROWS);
      readonly mobile = input<boolean | undefined>(undefined);
      readonly direction = input<"ltr" | "rtl">("ltr");
      readonly paginationMode = input<"paged" | "infinite">("paged");
      readonly maxHeight = input<number | undefined>(undefined);
      readonly selectable = input(false);
      readonly shownFeatures = computed(() =>
        this.selectable() ? [selection(), ...this.features()] : this.features()
      );
      readonly columns = COLS;
      readonly rowKey = (row: Task) => row.id;
    }

    async function mount(
      features: readonly AdaptTableFeature[],
      inputs: Partial<{
        data: readonly Task[];
        mobile: boolean;
        direction: "ltr" | "rtl";
        paginationMode: "paged" | "infinite";
        maxHeight: number;
        selectable: boolean;
      }> = {}
    ) {
      const fixture = TestBed.createComponent(Host);
      fixture.componentRef.setInput("features", features);
      for (const [name, value] of Object.entries(inputs)) {
        fixture.componentRef.setInput(name, value);
      }
      document.body.append(fixture.nativeElement as HTMLElement);
      fixture.autoDetectChanges();
      await fixture.whenStable();
      return () => fixture.whenStable();
    }

    function all(name: string, root: ParentNode = document): HTMLElement[] {
      return [...root.querySelectorAll<HTMLElement>(kitSelector(name))];
    }

    function texts(name: string, root: ParentNode = document): string[] {
      return all(name, root).map((element) => element.textContent.trim());
    }

    /** The body's rows as `group:<label>` or the row's title, in order. */
    function bodyOrder(): string[] {
      const body = all("tbody")[0]!;
      return [...body.children].map((row) =>
        row.getAttribute("data-adapttable-part") === "group-row"
          ? `group:${texts("group-label", row)[0]!}`
          : row
              .querySelector("td[data-adapttable-part='cell']")!
              .textContent.trim()
      );
    }

    /** A native drag event carrying a fake `DataTransfer`. */
    function dragEvent(type: string, transfer: FakeTransfer): Event {
      const event = new Event(type, { bubbles: true, cancelable: true });
      Object.defineProperty(event, "dataTransfer", { value: transfer });
      return event;
    }

    class FakeTransfer {
      private readonly data = new Map<string, string>();
      effectAllowed = "";
      dropEffect = "";
      get types(): string[] {
        return [...this.data.keys()];
      }
      setData(type: string, value: string): void {
        this.data.set(type, value);
      }
      getData(type: string): string {
        return this.data.get(type) ?? "";
      }
    }

    afterEach(() => {
      document.body.replaceChildren();
      document.body.removeAttribute("dir");
    });

    describe(`grouping (${kit.name} Angular)`, () => {
      for (const mobile of [false, true]) {
        it(`puts back a ${mobile ? "card " : ""}group checkbox the host refuses`, async () => {
          const asked: (readonly string[])[] = [];
          const settle = await mount(
            [
              selection({
                selectedIds: ["1"],
                onSelectionChange: (ids: readonly string[]) => {
                  asked.push(ids);
                },
              }),
              grouping<Task>("team"),
            ],
            { mobile }
          );
          const box = (index: number) => all("group-select")[index]!;
          const mixed = (element: HTMLElement) =>
            element instanceof HTMLInputElement
              ? element.indeterminate
              : element.getAttribute("aria-checked") === "mixed";
          expect(mixed(box(0))).toBe(true);
          for (const times of [1, 2]) {
            box(1).click();
            await settle();
            expect(asked).toHaveLength(times);
            expect(isChecked(box(1))).toBe(false);
          }
          box(0).click();
          await settle();
          expect(asked).toHaveLength(3);
          expect(isChecked(box(0))).toBe(false);
          expect(mixed(box(0))).toBe(true);
        });
      }

      for (const mobile of [false, true]) {
        const place = mobile ? "card" : "row";
        it(`marks a ${place}, and its group, by the id the selection gives it`, async () => {
          let selected: readonly string[] = [];
          const settle = await mount(
            [
              selection<Task>({
                getId: (task) => `task-${task.id}`,
                onSelectionChange: (ids) => {
                  selected = ids;
                },
              }),
              grouping<Task>("team"),
            ],
            { mobile }
          );
          const marked = () =>
            all(place).filter((row) => row.hasAttribute("data-selected"));
          all("group-select")[1]!.click();
          await settle();
          expect(selected).toEqual(["task-2", "task-5"]);
          expect(isChecked(all("group-select")[1]!)).toBe(true);
          expect(isChecked(all("group-select")[0]!)).toBe(false);
          expect(marked().map((row) => row.dataset.rowId)).toEqual(["2", "5"]);
          checkboxIn(all(place)[0]!).click();
          await settle();
          expect(selected).toEqual(["task-2", "task-5", "task-1"]);
          expect(marked()).toHaveLength(3);
          if (!mobile) {
            expect(all(place)[0]!.getAttribute("aria-selected")).toBe("true");
          }
        });
      }

      it("draws one header per group with its count and subtotal, rows beneath", async () => {
        await mount([grouping<Task>("team", { groupAggregates: sumPoints })]);
        expect(texts("group-label")).toEqual(["Core", "Web"]);
        expect(texts("group-count")).toEqual(["(3)", "(2)"]);
        const subtotals = all("group-aggregate");
        expect(
          subtotals.map((cell) => cell.getAttribute("data-column"))
        ).toEqual(["points", "points"]);
        expect(subtotals.map((cell) => cell.textContent.trim())).toEqual([
          "9",
          "6",
        ]);
        expect(bodyOrder()).toEqual([
          "group:Core",
          "Ship",
          "Plan",
          "Fix",
          "group:Web",
          "Test",
          "Demo",
        ]);
      });

      it("keeps the words of a group's caption whole", async () => {
        await mount([grouping("team")], { selectable: true });
        // The caption and the count take their cell's rule.
        for (const cell of all("group-cell")) {
          expect(cell.style.overflowWrap).toBe("break-word");
        }
        expect(all("group-cell")).toHaveLength(2);
      });

      it("shows every filtered row on one page while grouped", async () => {
        const many: Task[] = Array.from({ length: 30 }, (_, index) => ({
          id: String(index),
          title: `Task ${String(index)}`,
          team: index < 12 ? "Core" : "Web",
          points: 1,
        }));
        await mount([], { data: many });
        expect(all("cell").length / COLS.length).toBe(25);
        expect(texts("page-number")).toEqual(["1", "2"]);
        document.body.replaceChildren();

        await mount([grouping("team")], { data: many });
        expect(all("cell").length / COLS.length).toBe(30);
        expect(texts("group-count")).toEqual(["(12)", "(18)"]);
        expect(texts("page-number")).toEqual(["1"]);
      });

      it.each([
        [false, "ltr"],
        [false, "rtl"],
        [true, "ltr"],
        [true, "rtl"],
      ] as const)(
        "points closed groups into the row and open groups down (mobile=%s, dir=%s)",
        async (mobile, direction) => {
          document.body.setAttribute("dir", "rtl");
          const settle = await mount([grouping("team")], { mobile, direction });
          const toggle = () => all("group-toggle")[0]!;
          const wrapper = () =>
            toggle().querySelector<HTMLElement>(".group-chevron")!;
          const icon = () => toggle().querySelector<SVGElement>("svg")!;
          const rowPart = mobile ? "card" : "row";
          expect(all(rowPart)).toHaveLength(5);
          expect(toggle().getAttribute("aria-label")).toBe(
            "Collapse group: Core"
          );
          expect(icon().getAttribute("aria-hidden")).toBe("true");
          expect(icon().style.transform).toBe("rotate(90deg)");
          expect(getComputedStyle(wrapper()).transform === "scaleX(-1)").toBe(
            direction === "rtl"
          );
          toggle().click();
          await settle();
          expect(toggle().getAttribute("aria-label")).toBe(
            "Expand group: Core"
          );
          expect(toggle().getAttribute("aria-expanded")).toBe("false");
          expect(icon().style.transform).toBe("");
          expect(getComputedStyle(wrapper()).transform === "scaleX(-1)").toBe(
            direction === "rtl"
          );
          expect(all(rowPart)).toHaveLength(2);
          toggle().click();
          await settle();
          expect(icon().style.transform).toBe("rotate(90deg)");
          expect(all(rowPart)).toHaveLength(5);
        }
      );

      it("selects every row a grouped table shows with select all", async () => {
        const data = Array.from({ length: 40 }, (_, at) => ({
          ...ROWS[at % ROWS.length]!,
          id: String(at),
        }));
        const settle = await mount([grouping("team")], {
          data,
          selectable: true,
        });
        expect(all("row")).toHaveLength(40);
        const box = () =>
          document.querySelector<HTMLElement>(
            '[data-adapttable-part="selection-header"] :is(input, button)'
          )!;
        const selected = () =>
          all("row").filter((row) => row.ariaSelected === "true");
        box().click();
        await settle();
        expect(selected()).toHaveLength(40);
        box().click();
        await settle();
        expect(selected()).toHaveLength(0);
      });

      it("hides a group's rows when it collapses and brings them back", async () => {
        const settle = await mount([grouping("team")]);
        const toggle = all("group-toggle")[0]!;
        expect(toggle.getAttribute("aria-expanded")).toBe("true");
        expect(toggle.getAttribute("aria-label")).toBe("Collapse group: Core");

        toggle.click();
        await settle();
        expect(bodyOrder()).toEqual([
          "group:Core",
          "group:Web",
          "Test",
          "Demo",
        ]);
        const collapsed = all("group-toggle")[0]!;
        expect(collapsed.getAttribute("aria-expanded")).toBe("false");
        expect(collapsed.getAttribute("aria-label")).toBe("Expand group: Core");
        expect(all("group-row")[0]!.getAttribute("data-collapsed")).toBe(
          "true"
        );

        collapsed.click();
        await settle();
        expect(bodyOrder()).toEqual([
          "group:Core",
          "Ship",
          "Plan",
          "Fix",
          "group:Web",
          "Test",
          "Demo",
        ]);
      });

      it("closes the groups it is told from the start, and lets them open", async () => {
        let closed: string[] = [];
        const first = await mount([
          grouping("team", {
            onCollapsedGroupIdsChange: (ids) => {
              closed = ids;
            },
          }),
        ]);
        all("group-toggle")[0]!.click();
        await first();
        document.body.replaceChildren();

        const settle = await mount([
          grouping("team", { defaultCollapsedGroupIds: closed }),
        ]);
        expect(bodyOrder()).toEqual([
          "group:Core",
          "group:Web",
          "Test",
          "Demo",
        ]);
        all("group-toggle")[0]!.click();
        await settle();
        expect(bodyOrder()).toHaveLength(7);
      });

      it("nests a second level, and closes one branch alone", async () => {
        const settle = await mount([grouping<Task>(["team", "status"])]);
        const drawn = () =>
          bodyOrder().map((line) => line.replace(/^group:/, "- "));
        expect(drawn()).toEqual([
          "- Core",
          "- Open",
          "Ship",
          "Fix",
          "- Done",
          "Plan",
          "- Web",
          "- Open",
          "Test",
          "- Done",
          "Demo",
        ]);
        // The first team's open tasks.
        all("group-toggle")[1]!.click();
        await settle();
        expect(drawn()).toEqual([
          "- Core",
          "- Open",
          "- Done",
          "Plan",
          "- Web",
          "- Open",
          "Test",
          "- Done",
          "Demo",
        ]);
        all("group-toggle")[0]!.click();
        await settle();
        expect(drawn()).toEqual([
          "- Core",
          "- Web",
          "- Open",
          "Test",
          "- Done",
          "Demo",
        ]);
        // The branch opens again as it was left.
        all("group-toggle")[0]!.click();
        await settle();
        expect(drawn().slice(0, 5)).toEqual([
          "- Core",
          "- Open",
          "- Done",
          "Plan",
          "- Web",
        ]);
      });

      it("closes each group with a footer carrying its subtotal", async () => {
        await mount([
          grouping<Task>("team", {
            groupAggregates: sumPoints,
            groupFooters: true,
          }),
        ]);
        const footers = all("group-footer-row");
        expect(footers.map((row) => texts("group-label", row)[0])).toEqual([
          "Core total",
          "Web total",
        ]);
        expect(footers.map((row) => texts("group-aggregate", row)[0])).toEqual([
          "9",
          "6",
        ]);
        expect(all("group-toggle-spacer", footers[0])).toHaveLength(2);
        expect(all("group-toggle", footers[0])).toHaveLength(0);
      });

      it("orders groups by the host's group sort", async () => {
        await mount([grouping<Task>("team", { groupSort: "label-desc" })]);
        expect(bodyOrder()).toEqual([
          "group:Web",
          "Test",
          "Demo",
          "group:Core",
          "Ship",
          "Plan",
          "Fix",
        ]);
      });

      it("draws only the groups the host's group filter keeps", async () => {
        await mount([
          grouping<Task>("team", {
            groupFilter: (group) => group.leafRows.length > 2,
          }),
        ]);
        expect(texts("group-label")).toEqual(["Core"]);
        expect(bodyOrder()).toEqual(["group:Core", "Ship", "Plan", "Fix"]);
      });

      it("reveals more groups a page at a time", async () => {
        const settle = await mount([grouping("team", { groupPageSize: 1 })]);
        expect(texts("group-label")).toEqual(["Core"]);
        const more = all("group-more")[0]!;
        expect(more.textContent.trim()).toBe("Show 1 more group");
        expect(all("group-more-row")).toHaveLength(1);
        more.click();
        await settle();
        expect(texts("group-label")).toEqual(["Core", "Web"]);
        expect(all("group-more")).toHaveLength(0);
      });

      it("groups phone cards under header cards", async () => {
        const settle = await mount([grouping("team")], { mobile: true });
        expect(texts("group-label")).toEqual(["Core", "Web"]);
        expect(all("group-card")).toHaveLength(2);
        expect(all("card")).toHaveLength(5);
        all("group-toggle")[1]!.click();
        await settle();
        expect(all("card")).toHaveLength(3);
      });

      it("steps a nested group's card in, and the cards of its rows", async () => {
        await mount([grouping<Task>(["team", "status"])], { mobile: true });
        const steps = [
          ...document.querySelector(kitSelector("cards"))!.children,
        ].map((item) => (item as HTMLElement).style.marginInlineStart);
        // Core, Open, Ship, Fix, Done, Plan, then Web the same way.
        const nested = "1.25rem";
        expect(steps).toEqual([
          "",
          nested,
          nested,
          nested,
          nested,
          nested,
          "",
          nested,
          nested,
          nested,
          nested,
        ]);
      });

      it("stands the button for more rows as deep as its group's heading", async () => {
        await mount(
          [grouping<Task>(["team", "status"], { groupRowPageSize: 1 })],
          { mobile: true }
        );
        const step = (name: string) => {
          const item = all(name).at(0)?.closest("li");
          return item?.style.marginInlineStart;
        };
        expect(step("group-more")).toBe("1.25rem");
      });

      it("keeps the button for more rows of one level of groups flush", async () => {
        await mount([grouping("team", { groupRowPageSize: 1 })], {
          mobile: true,
        });
        const more = all("group-more");
        expect(more.length).toBeGreaterThan(0);
        for (const button of more)
          expect(button.closest("li")?.style.marginInlineStart).toBe("");
      });

      it("keeps the cards of one level of groups flush", async () => {
        await mount([grouping("team")], { mobile: true });
        for (const card of all("card"))
          expect(card.style.marginInlineStart).toBe("");
      });

      it("gives a group card's toggle a whole fingertip", async () => {
        await mount([grouping("team")], { mobile: true });
        for (const toggle of all("group-toggle")) {
          const { minWidth, minHeight } = getComputedStyle(toggle);
          expect([minWidth, minHeight]).toEqual(["44px", "44px"]);
        }
      });

      it("groups by a column dragged from its header into the panel", async () => {
        const settle = await mount([groupingPanel()]);
        expect(all("group-row")).toHaveLength(0);
        const teamHeader = all("header-cell")[1]!;
        expect(teamHeader.getAttribute("draggable")).toBe("true");

        const transfer = new FakeTransfer();
        teamHeader.dispatchEvent(dragEvent("dragstart", transfer));
        await settle();
        const zone = all("grouping-drop-zone")[0]!;
        zone.dispatchEvent(dragEvent("dragover", transfer));
        zone.dispatchEvent(dragEvent("drop", transfer));
        await settle();

        expect(texts("grouping-chip")).toEqual([
          expect.stringContaining("Team"),
        ]);
        expect(texts("group-label")).toEqual(["Core", "Web"]);
      });

      it("windows a grouped body over its headers and rows", async () => {
        const many: Task[] = Array.from({ length: 40 }, (_, index) => ({
          id: String(index),
          title: `Task ${String(index)}`,
          team: index % 2 === 0 ? "Core" : "Web",
          points: 1,
        }));
        await mount([grouping("team"), virtualize({ estimateRowSize: 40 })], {
          data: many,
          paginationMode: "infinite",
          maxHeight: 200,
        });
        // jsdom lays nothing out, so the window holds no entry yet: the spacer
        // stands in for every entry — both headers and all forty rows — at the
        // estimated size, where a flat window would count rows alone.
        expect(all("group-row")).toHaveLength(0);
        const spacer = all("virtual-spacer");
        expect(spacer).toHaveLength(1);
        expect(spacer[0]!.querySelector("td")!.style.height).toBe(
          `${String((40 + 2) * 40)}px`
        );
      });
    });
  });
}
