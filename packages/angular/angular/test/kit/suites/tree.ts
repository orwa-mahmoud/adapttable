import {
  type AdaptTableFeature,
  type ColumnDef,
  type TableLabels,
} from "@adapttable/angular";
import { tree as bindingTree } from "@adapttable/angular/features";
import {
  collectConformanceTests,
  type ConformanceTest,
} from "@adapttable/core/conformance";
import { Component, signal } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { expect, vi } from "vitest";

import type { AngularKitUnderTest } from "../kit";

/**
 * The shared `tree.test.ts` suite: behaviour every Angular kit shows.
 *
 * @param kit - The kit under test.
 * @returns The tests, for the kit's runner to register.
 */
export function treeTests(
  kit: AngularKitUnderTest
): readonly ConformanceTest[] {
  const { Table: AdaptDataTable, kitSelector } = kit;
  const { cards, rowReorder, selection, tree, virtualize } = kit.features;
  return collectConformanceTests(({ describe, it, afterEach }) => {
    /**
     * Tree rows through the each kit table: the chevron in the tree column, the
     * indent by depth, children fetched as a node opens, and the same disclosure
     * at the head of each phone card.
     */

    interface Person {
      id: string;
      name: string;
      team: string;
      reports?: Person[];
    }

    const PEOPLE: Person[] = [
      {
        id: "1",
        name: "Ada",
        team: "Core",
        reports: [
          {
            id: "2",
            name: "Grace",
            team: "Core",
            reports: [{ id: "3", name: "Linus", team: "Web" }],
          },
        ],
      },
      { id: "4", name: "Alan", team: "Data" },
    ];

    /** Ada has two reports here, so she can be ticked in part. */
    const TEAM: Person[] = [
      {
        ...PEOPLE[0]!,
        reports: [
          ...PEOPLE[0]!.reports!,
          { id: "5", name: "Mary", team: "Core" },
        ],
      },
      PEOPLE[1]!,
    ];

    const COLUMNS: ColumnDef<Person>[] = [
      { key: "name", accessor: (row) => row.name },
      { key: "team", accessor: (row) => row.team },
    ];

    let people = PEOPLE;
    let mobile = false;
    let controlled = false;
    let onLoadChildren: ((row: Person) => Promise<void>) | undefined;
    let features: readonly AdaptTableFeature[] | undefined;

    @Component({
      imports: [AdaptDataTable],
      template: `
        <adapt-data-table
          [data]="rows()"
          [columns]="columns"
          [rowKey]="rowKey"
          [forceMobile]="mobile"
          [dir]="direction()"
          [labels]="labels()"
          paginationMode="infinite"
          [maxHeight]="400"
          [features]="features"
        />
      `,
    })
    class Host {
      readonly rows = signal<readonly Person[]>(people);
      readonly columns = COLUMNS;
      readonly rowKey = (row: Person) => row.id;
      readonly mobile = mobile;
      readonly direction = signal<"ltr" | "rtl">("ltr");
      readonly labels = signal<TableLabels>({});
      readonly expandedIds = signal<readonly string[]>([]);
      readonly onExpandedIdsChange = vi.fn((ids: string[]) => {
        this.expandedIds.set(ids);
      });
      readonly features = features ?? [
        tree<Person>({
          getChildren: (row) => row.reports,
          hasChildren: (row) => row.reports !== undefined || row.id === "4",
          onLoadChildren,
          ...(controlled
            ? {
                expandedIds: this.expandedIds,
                onExpandedIdsChange: this.onExpandedIdsChange,
              }
            : {}),
        }),
      ];
    }

    async function mount() {
      const fixture = TestBed.createComponent(Host);
      document.body.append(fixture.nativeElement as HTMLElement);
      fixture.autoDetectChanges();
      await fixture.whenStable();
      return {
        host: fixture.componentInstance,
        root: fixture.nativeElement as HTMLElement,
        settle: () => fixture.whenStable(),
      };
    }

    const parts = (name: string, root: ParentNode = document) => [
      ...root.querySelectorAll<HTMLElement>(kitSelector(name)),
    ];
    const rowIds = (part: "row" | "card", root: ParentNode = document) =>
      parts(part, root).map((row) => row.getAttribute("data-row-id"));
    const toggleOf = (container: Element) =>
      container.querySelector<HTMLButtonElement>(kitSelector("tree-toggle"))!;
    const rowById = (id: string) =>
      document.querySelector(`${kitSelector("row")}[data-row-id="${id}"]`)!;

    afterEach(() => {
      document.body.replaceChildren();
      people = PEOPLE;
      document.body.removeAttribute("dir");
      mobile = false;
      controlled = false;
      onLoadChildren = undefined;
      features = undefined;
    });

    describe(`the ${kit.name} table's tree`, () => {
      it("starts folded, with a chevron in the tree column only", async () => {
        await mount();
        expect(rowIds("row")).toEqual(["1", "4"]);
        const cells = rowById("1").querySelectorAll(kitSelector("cell"));
        const treeCell = cells[0]!.querySelector(kitSelector("tree-cell"));
        expect(treeCell?.textContent).toContain("Ada");
        expect(cells[1]!.querySelector(kitSelector("tree-cell"))).toBeNull();
        expect(cells[1]!.textContent.trim()).toBe("Core");
        const toggle = toggleOf(rowById("1"));
        expect(toggle.getAttribute("aria-expanded")).toBe("false");
        expect(toggle.getAttribute("aria-label")).toBe("Expand row");
      });

      it.each([false, true])(
        "follows independent host expansion signals through callbacks and external clears (mobile=%s)",
        async (isMobile) => {
          mobile = isMobile;
          controlled = true;
          const first = await mount();
          const second = await mount();
          const part = isMobile ? "card" : "row";
          const row = (root: ParentNode, id: string) =>
            root.querySelector(`${kitSelector(part)}[data-row-id="${id}"]`)!;
          const ids = (root: ParentNode) => rowIds(part, root);
          expect(ids(first.root)).toEqual(["1", "4"]);
          expect(ids(second.root)).toEqual(["1", "4"]);

          toggleOf(row(first.root, "1")).click();
          await first.settle();
          expect(first.host.onExpandedIdsChange).toHaveBeenLastCalledWith([
            "1",
          ]);
          expect(first.host.expandedIds()).toEqual(["1"]);
          expect(ids(first.root)).toEqual(["1", "2", "4"]);
          expect(
            toggleOf(row(first.root, "1")).getAttribute("aria-expanded")
          ).toBe("true");
          expect(ids(second.root)).toEqual(["1", "4"]);
          expect(second.host.onExpandedIdsChange).not.toHaveBeenCalled();

          toggleOf(row(first.root, "2")).click();
          await first.settle();
          expect(first.host.expandedIds()).toEqual(["1", "2"]);
          expect(ids(first.root)).toEqual(["1", "2", "3", "4"]);
          first.host.expandedIds.set(["1"]);
          await first.settle();
          expect(ids(first.root)).toEqual(["1", "2", "4"]);
          expect(
            toggleOf(row(first.root, "2")).getAttribute("aria-expanded")
          ).toBe("false");
          toggleOf(row(first.root, "1")).click();
          await first.settle();
          expect(first.host.onExpandedIdsChange).toHaveBeenLastCalledWith([]);
          expect(ids(first.root)).toEqual(["1", "4"]);

          second.host.expandedIds.set(["1", "2"]);
          await second.settle();
          expect(ids(second.root)).toEqual(["1", "2", "3", "4"]);
          expect(ids(first.root)).toEqual(["1", "4"]);
          second.host.expandedIds.set([]);
          await second.settle();
          expect(ids(second.root)).toEqual(["1", "4"]);
          expect(
            toggleOf(row(second.root, "1")).getAttribute("aria-expanded")
          ).toBe("false");
          expect(second.host.onExpandedIdsChange).not.toHaveBeenCalled();
          expect(first.host.onExpandedIdsChange).toHaveBeenCalledTimes(3);
        }
      );

      it("relabels desktop tree disclosures when only the labels change", async () => {
        const { host, settle } = await mount();
        const toggle = toggleOf(rowById("1"));
        expect(toggle.getAttribute("aria-label")).toBe("Expand row");
        host.labels.set({
          expandRow: "Afficher les enfants",
          collapseRow: "Masquer les enfants",
        });
        await settle();
        expect(toggle.getAttribute("aria-label")).toBe("Afficher les enfants");
        expect(rowIds("row")).toEqual(["1", "4"]);
        toggle.click();
        await settle();
        expect(toggle.getAttribute("aria-label")).toBe("Masquer les enfants");
        expect(rowIds("row")).toEqual(["1", "2", "4"]);
        host.labels.set({
          expandRow: "Show children",
          collapseRow: "Hide children",
        });
        await settle();
        expect(toggle.getAttribute("aria-label")).toBe("Hide children");
        expect(rowIds("row")).toEqual(["1", "2", "4"]);
      });

      it("opens the nodes it is told from the start, and lets them fold", async () => {
        features = [
          tree<Person>({
            getChildren: (row) => row.reports,
            defaultExpandedIds: ["1"],
          }),
        ];
        const { settle } = await mount();
        expect(rowIds("row")).toEqual(["1", "2", "4"]);
        toggleOf(rowById("1")).click();
        await settle();
        expect(rowIds("row")).toEqual(["1", "4"]);
      });

      it("opens a node to show its children, indented by depth", async () => {
        const { settle } = await mount();
        toggleOf(rowById("1")).click();
        await settle();
        expect(rowIds("row")).toEqual(["1", "2", "4"]);
        expect(toggleOf(rowById("1")).getAttribute("aria-expanded")).toBe(
          "true"
        );
        const child = rowById("2").querySelector<HTMLElement>(
          kitSelector("tree-cell")
        )!;
        expect(child.style.paddingInlineStart).toBe("1.5rem");

        toggleOf(rowById("2")).click();
        await settle();
        expect(rowIds("row")).toEqual(["1", "2", "3", "4"]);
        // A leaf holds the chevron's place, so its name lines up.
        expect(
          rowById("3").querySelector(kitSelector("tree-spacer"))
        ).not.toBeNull();

        toggleOf(rowById("1")).click();
        await settle();
        expect(rowIds("row")).toEqual(["1", "4"]);
      });

      it("fetches a node's children as it opens, and shows it loading", async () => {
        let finish!: () => void;
        onLoadChildren = vi.fn(
          () =>
            new Promise<void>((done) => {
              finish = done;
            })
        );
        const { host, settle } = await mount();
        toggleOf(rowById("4")).click();
        await settle();
        expect(onLoadChildren).toHaveBeenCalledWith(
          expect.objectContaining({ id: "4" })
        );
        expect(toggleOf(rowById("4")).getAttribute("aria-busy")).toBe("true");

        host.rows.set([
          PEOPLE[0]!,
          {
            ...PEOPLE[1]!,
            reports: [{ id: "5", name: "Barbara", team: "Data" }],
          },
        ]);
        finish();
        await settle();
        await vi.waitFor(() => {
          expect(toggleOf(rowById("4")).getAttribute("aria-busy")).toBeNull();
        });
        expect(rowIds("row")).toEqual(["1", "4", "5"]);
      });

      it("leads each phone card with the disclosure, and indents a child card", async () => {
        mobile = true;
        const { settle } = await mount();
        const card = (id: string) =>
          document.querySelector<HTMLElement>(
            `${kitSelector("card")}[data-row-id="${id}"]`
          )!;
        expect(rowIds("card")).toEqual(["1", "4"]);
        toggleOf(card("1")).click();
        await settle();
        expect(rowIds("card")).toEqual(["1", "2", "4"]);
        expect(card("2").style.marginInlineStart).toBe("1.25rem");
        expect(card("1").style.marginInlineStart).toBe("");
        expect(toggleOf(card("1")).getAttribute("aria-expanded")).toBe("true");
      });

      it.each([false, true])(
        "follows live inherited direction without turning an open chevron sideways (mobile=%s)",
        async (isMobile) => {
          mobile = isMobile;
          document.body.setAttribute("dir", "rtl");
          const { host, settle } = await mount();
          const row = parts(isMobile ? "card" : "row")[0]!;
          const toggle = toggleOf(row);
          const wrapper = toggle.querySelector<HTMLElement>(".tree-chevron")!;
          const icon = toggle.querySelector<SVGElement>("svg")!;
          expect(icon.getAttribute("aria-hidden")).toBe("true");
          expect(icon.querySelector("path")?.getAttribute("d")).toBe(
            "m9 6 6 6-6 6"
          );
          expect(icon.style.transform).toBe("");
          expect(getComputedStyle(wrapper).transform).not.toBe("scaleX(-1)");

          host.direction.set("rtl");
          await settle();
          expect(getComputedStyle(wrapper).transform).toBe("scaleX(-1)");
          toggle.click();
          await settle();
          expect(toggle.getAttribute("aria-expanded")).toBe("true");
          expect(toggle.getAttribute("aria-label")).toBe("Collapse row");
          expect(icon.style.transform).toBe("rotate(90deg)");

          host.direction.set("ltr");
          await settle();
          expect(getComputedStyle(wrapper).transform).not.toBe("scaleX(-1)");
          expect(icon.style.transform).toBe("rotate(90deg)");
          toggle.click();
          await settle();
          expect(icon.style.transform).toBe("");
          expect(toggle.getAttribute("aria-label")).toBe("Expand row");
        }
      );

      it("windows a virtualized tree over its open nodes", async () => {
        // jsdom lays nothing out: give the scroll box a height to window into.
        vi.spyOn(
          HTMLElement.prototype,
          "offsetHeight",
          "get"
        ).mockImplementation(function (this: HTMLElement) {
          return this.dataset.adapttablePart === "scroll-box" ? 200 : 40;
        });
        features = [
          tree<Person>({ getChildren: (row) => row.reports }),
          virtualize({ estimateRowSize: 40 }),
        ];
        const { settle } = await mount();
        expect(rowIds("row")).toEqual(["1", "4"]);
        toggleOf(rowById("1")).click();
        await settle();
        expect(rowIds("row")).toEqual(["1", "2", "4"]);
        expect(
          rowById("2").querySelector(kitSelector("tree-cell"))
        ).not.toBeNull();
      });

      it("draws the rows flat when no hierarchy is given", async () => {
        features = [tree<Person>()];
        await mount();
        expect(rowIds("row")).toEqual(["1", "4"]);
        expect(parts("tree-cell")).toEqual([]);
      });

      describe.each([
        ["rows", false],
        ["cards", true],
      ] as const)("selecting %s", (_, phone) => {
        /** Mount the tree with `selection()`, and what the host was told. */
        async function select(options: {
          readonly open?: readonly string[];
          readonly branches?: boolean;
          readonly getId?: (row: Person) => string;
        }) {
          const told = vi.fn<(ids: string[]) => void>();
          people = TEAM;
          mobile = phone;
          features = [
            cards(),
            selection<Person>({
              onSelectionChange: told,
              ...(options.getId ? { getId: options.getId } : {}),
            }),
            tree<Person>({
              getChildren: (row) => row.reports,
              defaultExpandedIds: options.open ?? ["1", "2"],
              ...(options.branches ? { selectDescendants: true } : {}),
            }),
          ];
          const { settle } = await mount();
          const box = (id: string) =>
            document.querySelector<HTMLElement>(
              `[data-row-id="${id}"] :is(input[type="checkbox"], [role="checkbox"])`
            )!;
          return {
            box,
            state: (id: string) => {
              const control = box(id);
              if (!(control instanceof HTMLInputElement))
                return control.getAttribute("aria-checked");
              return control.indeterminate ? "mixed" : String(control.checked);
            },
            press: async (control: HTMLElement) => {
              control.click();
              await settle();
              return [...(told.mock.lastCall?.[0] ?? [])].sort((a, b) =>
                a.localeCompare(b)
              );
            },
          };
        }

        it("ticks one row at a time by default", async () => {
          const { box, press, state } = await select({});
          expect(await press(box("1"))).toEqual(["1"]);
          expect(state("2")).toBe("false");
        });

        it("ticks a branch with its parent, and marks a parent of some", async () => {
          const { box, press, state } = await select({ branches: true });
          expect(await press(box("3"))).toEqual(["2", "3"]);
          expect(state("2")).toBe("true");
          expect(state("1")).toBe("mixed");
          expect(await press(box("1"))).toEqual(["1", "2", "3", "5"]);
          expect(state("5")).toBe("true");
          expect(await press(box("5"))).toEqual(["2", "3"]);
          expect(state("1")).toBe("mixed");
        });

        it("takes the folded rows of a branch too", async () => {
          const { box, press } = await select({ branches: true, open: [] });
          expect(await press(box("1"))).toEqual(["1", "2", "3", "5"]);
        });

        it("names a branch by the ids the selection holds", async () => {
          const { box, press } = await select({
            branches: true,
            open: [],
            getId: (row) => `person-${row.id}`,
          });
          expect(await press(box("1"))).toEqual([
            "person-1",
            "person-2",
            "person-3",
            "person-5",
          ]);
        });
      });

      it("takes every row the tree shows with select all", async () => {
        const told = vi.fn<(ids: string[]) => void>();
        mobile = false;
        features = [
          selection<Person>({ onSelectionChange: told }),
          tree<Person>({
            getChildren: (row) => row.reports,
            defaultExpandedIds: ["1"],
          }),
        ];
        const { settle } = await mount();
        document
          .querySelector<HTMLElement>(
            '[data-adapttable-part="selection-header"] :is(input, button)'
          )!
          .click();
        await settle();
        expect(told).toHaveBeenLastCalledWith(["1", "2", "4"]);
      });

      it("walks the tree but draws each cell plain when no kit fills the tree cell", async () => {
        features = [bindingTree<Person>({ getChildren: (row) => row.reports })];
        await mount();
        expect(rowIds("row")).toEqual(["1", "4"]);
        expect(parts("tree-cell")).toEqual([]);
        expect(rowById("1").textContent).toContain("Ada");
      });
    });

    describe("rows that are moved", () => {
      const reordered = vi.fn();
      const adopted = vi.fn();
      const grip = (id: string) => parts("row-reorder-handle", rowById(id))[0]!;
      async function mountMoving() {
        people = TEAM;
        features = [
          tree<Person>({
            getChildren: (row) => row.reports,
            defaultExpandedIds: ["1"],
          }),
          rowReorder<Person>(reordered, {
            movePolicy: "auto",
            onTreeMove: (row, from, to, position) => {
              adopted(row.id, from.id, to.id, position);
            },
          }),
        ];
        reordered.mockClear();
        adopted.mockClear();
        const { settle } = await mount();
        expect(rowIds("row")).toEqual(["1", "2", "5", "4"]);
        const press = async (id: string, ...keys: string[]) => {
          grip(id).focus();
          for (const key of keys) {
            grip(id).dispatchEvent(
              new KeyboardEvent("keydown", {
                key,
                bubbles: true,
                cancelable: true,
              })
            );
            await settle();
          }
        };
        return { press, settle };
      }

      it("keeps a row among its siblings, by their positions", async () => {
        const { press } = await mountMoving();
        await press("2", " ", "ArrowDown", " ");
        expect(reordered.mock.calls.map(([from, to]) => [from, to])).toEqual([
          [0, 1],
        ]);
        expect(adopted).not.toHaveBeenCalled();
      });

      it("hands a row to another parent, by keyboard and by drag", async () => {
        const { press, settle } = await mountMoving();
        await press("5", " ", "ArrowDown", " ");
        expect(adopted.mock.calls).toEqual([["5", "1", null, 2]]);
        adopted.mockClear();
        const payloads = new Map<string, string>();
        const transfer = {
          effectAllowed: "none",
          dropEffect: "none",
          setData: (type: string, value: string) => {
            payloads.set(type, value);
          },
          getData: (type: string) => payloads.get(type) ?? "",
        };
        const drag = (type: string) => {
          const event = new MouseEvent(type, {
            bubbles: true,
            cancelable: true,
          });
          Object.defineProperty(event, "dataTransfer", { value: transfer });
          return event;
        };
        const target = rowById("2");
        vi.spyOn(target, "getBoundingClientRect").mockReturnValue(
          new DOMRect(0, 0, 300, 40)
        );
        grip("4").dispatchEvent(drag("dragstart"));
        await settle();
        target.dispatchEvent(drag("dragover"));
        await settle();
        target.dispatchEvent(drag("drop"));
        await settle();
        expect(adopted.mock.calls).toEqual([["4", null, "1", 0]]);
        expect(reordered).not.toHaveBeenCalled();
      });
    });

    interface Folder {
      id: string;
      name: string;
      parentId: string | null;
    }

    @Component({
      imports: [AdaptDataTable],
      template: `<adapt-data-table
        [data]="rows"
        [columns]="columns"
        [rowKey]="rowKey"
        [forceMobile]="false"
        [features]="features"
      />`,
    })
    class FlatHost {
      readonly rows: Folder[] = [
        { id: "src", name: "src", parentId: null },
        { id: "index", name: "index.ts", parentId: "src" },
      ];
      readonly columns: ColumnDef<Folder>[] = [{ key: "name" }];
      readonly rowKey = (row: Folder) => row.id;
      readonly features = [
        tree<Folder>({ getParentId: (row) => row.parentId }),
      ];
    }

    it("starts from the rows whose parent is null", async () => {
      const fixture = TestBed.createComponent(FlatHost);
      document.body.append(fixture.nativeElement as HTMLElement);
      fixture.autoDetectChanges();
      await fixture.whenStable();
      expect(rowIds("row")).toEqual(["src"]);
      toggleOf(rowById("src")).click();
      await fixture.whenStable();
      expect(rowIds("row")).toEqual(["src", "index"]);
    });
  });
}
