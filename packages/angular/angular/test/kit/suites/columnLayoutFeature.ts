import {
  type AdaptTableFeature,
  type ColumnDef,
  type ColumnLayoutState,
} from "@adapttable/angular";
import { resetDevWarnings } from "@adapttable/core/binding";
import {
  collectConformanceTests,
  type ConformanceTest,
} from "@adapttable/core/conformance";
import { Component, input } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { expect, vi } from "vitest";

import type { AngularKitUnderTest } from "../kit";

const NOTICE = "no layout feature is composed";

/**
 * The shared `columnLayoutFeature.test.ts` suite: `columnLayout()` from a
 * kit's `/column-layout` entry applies the layout a table is given, in that
 * kit's own table and cards, and draws no control. Without a layout feature
 * the table keeps its declared columns and says so in development.
 *
 * @param kit - The kit under test.
 * @returns The tests, for the kit's runner to register.
 */
export function columnLayoutFeatureTests(
  kit: AngularKitUnderTest
): readonly ConformanceTest[] {
  const { Table: AdaptDataTable, kitSelector } = kit;
  const { columnLayout, resizableColumns } = kit.features;
  return collectConformanceTests(({ describe, it, afterEach }) => {
    interface Row {
      id: string;
      name: string;
      team: string;
      note: string;
    }

    const ROWS: Row[] = [
      { id: "1", name: "Ada", team: "Core", note: "On leave" },
      { id: "2", name: "Zoe", team: "Web", note: "New joiner" },
    ];
    const COLUMNS: ColumnDef<Row>[] = [
      {
        key: "name",
        header: "Name",
        renameable: true,
        accessor: (row) => row.name,
      },
      { key: "team", header: "Team", accessor: (row) => row.team },
      { key: "note", header: "Note", accessor: (row) => row.note },
    ];
    const LAYOUT: ColumnLayoutState = {
      hidden: ["note"],
      order: ["team", "name"],
      pinned: { team: "start" },
      widths: { name: 240 },
    };

    @Component({
      imports: [AdaptDataTable],
      template: `<adapt-data-table
        [data]="rows"
        [columns]="columns"
        [rowKey]="rowKey"
        [urlSync]="false"
        [forceMobile]="mobile()"
        [features]="features()"
        [columnLayout]="columnLayout()"
        [defaultColumnLayout]="defaultColumnLayout()"
      />`,
    })
    class LayoutHost {
      readonly features = input<readonly AdaptTableFeature[]>([]);
      readonly mobile = input(false);
      readonly columnLayout = input<ColumnLayoutState | undefined>(undefined);
      readonly defaultColumnLayout = input<
        Partial<ColumnLayoutState> | undefined
      >(undefined);
      readonly rows = ROWS;
      readonly columns = COLUMNS;
      readonly rowKey = (row: Row) => row.id;
    }

    let warn: ReturnType<typeof vi.spyOn>;
    const warned = (): string => warn.mock.calls.flat().map(String).join("\n");

    async function draw(
      layout: {
        readonly columnLayout?: ColumnLayoutState;
        readonly defaultColumnLayout?: Partial<ColumnLayoutState>;
      },
      {
        mobile = false,
        features = [columnLayout()],
      }: {
        readonly mobile?: boolean;
        readonly features?: readonly AdaptTableFeature[];
      } = {}
    ): Promise<HTMLElement> {
      resetDevWarnings();
      warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
      const fixture = TestBed.createComponent(LayoutHost);
      fixture.componentRef.setInput("features", features);
      fixture.componentRef.setInput("mobile", mobile);
      fixture.componentRef.setInput("columnLayout", layout.columnLayout);
      fixture.componentRef.setInput(
        "defaultColumnLayout",
        layout.defaultColumnLayout
      );
      const root = fixture.nativeElement as HTMLElement;
      document.body.append(root);
      fixture.autoDetectChanges();
      await fixture.whenStable();
      await Promise.resolve();
      await fixture.whenStable();
      return root;
    }

    afterEach(() => {
      document.body.replaceChildren();
      vi.restoreAllMocks();
      resetDevWarnings();
    });

    /** The data columns the header draws, first to last. */
    const headerKeys = (root: HTMLElement): (string | null)[] =>
      [...root.querySelectorAll(kitSelector("header-cell"))]
        .map((cell) => cell.getAttribute("data-column-key"))
        .filter((key) => key !== null && key !== "");
    const head = (root: HTMLElement, key: string): HTMLElement => {
      const cell = root.querySelector<HTMLElement>(
        `th[data-column-key="${key}"]`
      );
      if (!cell) throw new Error(`no header cell is drawn for "${key}"`);
      return cell;
    };
    const bodyCell = (root: HTMLElement, key: string): HTMLElement => {
      const cell = root.querySelector<HTMLElement>(
        `td[data-column-key="${key}"]`
      );
      if (!cell) throw new Error(`no body cell is drawn for "${key}"`);
      return cell;
    };

    describe(`columnLayout() (${kit.name})`, () => {
      it("leaves out the hidden column and draws the rest in the layout's order", async () => {
        const root = await draw({ defaultColumnLayout: LAYOUT });

        expect(headerKeys(root)).toEqual(["team", "name"]);
        expect(root.textContent).not.toContain("On leave");
        expect(root.textContent).toContain("Ada");
        expect(warned()).not.toContain(NOTICE);
      });

      it("pins the pinned column and no other", async () => {
        const root = await draw({ defaultColumnLayout: LAYOUT });

        expect(bodyCell(root, "team").getAttribute("data-pinned")).toBe(
          "start"
        );
        expect(bodyCell(root, "name").getAttribute("data-pinned")).toBeNull();
      });

      it("gives a column the layout's width", async () => {
        const root = await draw({ defaultColumnLayout: LAYOUT });

        expect(head(root, "name").style.width).toBe("240px");
      });

      it("applies a controlled layout the same way", async () => {
        const root = await draw({ columnLayout: LAYOUT });

        expect(headerKeys(root)).toEqual(["team", "name"]);
        expect(head(root, "name").style.width).toBe("240px");
      });

      it("draws no columns menu and no resize handle", async () => {
        const root = await draw({ defaultColumnLayout: LAYOUT });

        expect(
          root.querySelector(kitSelector("column-menu-button"))
        ).toBeNull();
        expect(root.querySelector(kitSelector("resize-handle"))).toBeNull();
      });

      it("leaves the hidden column off the cards", async () => {
        const root = await draw(
          { defaultColumnLayout: LAYOUT },
          { mobile: true }
        );

        expect(root.textContent).toContain("Ada");
        expect(root.textContent).toContain("Core");
        expect(root.textContent).not.toContain("On leave");
      });

      it("keeps the declared columns and names the feature to add when no layout feature is composed", async () => {
        const root = await draw(
          { defaultColumnLayout: LAYOUT },
          { features: [] }
        );

        expect(headerKeys(root)).toEqual(["name", "team", "note"]);
        expect(bodyCell(root, "team").getAttribute("data-pinned")).toBeNull();
        expect(head(root, "name").style.width).not.toBe("240px");
        expect(warned()).toContain(NOTICE);
        expect(warned()).toContain("Add `columnLayout()`");
      });

      it("stays quiet when another layout feature applies it", async () => {
        const root = await draw(
          { defaultColumnLayout: LAYOUT },
          { features: [resizableColumns()] }
        );

        expect(headerKeys(root)).toEqual(["team", "name"]);
        expect(warned()).not.toContain(NOTICE);
      });

      it("applies the layout's display names with a layout feature alone", async () => {
        const layout = {
          defaultColumnLayout: { names: { name: "Account owner" } },
        };
        const named = await draw(layout);
        expect(head(named, "name").textContent).toContain("Account owner");
        expect(warned()).not.toContain("the names of a column layout");

        const plain = await draw(layout, { features: [] });
        expect(head(plain, "name").textContent).not.toContain("Account owner");
        expect(warned()).toContain("the names of a column layout");
        expect(warned()).toContain("`columnLayout()`");
      });
    });
  });
}
