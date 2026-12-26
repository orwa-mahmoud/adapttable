import {
  AdaptPivotRowHeader,
  pivot,
  type PivotField,
} from "@adapttable/angular/pivot";
import type { PivotConfig } from "@adapttable/core";
import {
  collectConformanceTests,
  type ConformanceTest,
} from "@adapttable/core/conformance";
import { TestBed } from "@angular/core/testing";
import { expect, vi } from "vitest";

import { type AngularKitUnderTest, kitComponent } from "../kit";

/**
 * The shared `pivot.test.ts` suite: behaviour every Angular kit shows.
 *
 * @param kit - The kit under test.
 * @returns The tests, for the kit's runner to register.
 */
export function pivotTests(
  kit: AngularKitUnderTest
): readonly ConformanceTest[] {
  const { kitSelector } = kit;
  const pivotTableModel = kitComponent(kit, "pivotTableModel");
  const AdaptPivotPanel = kitComponent(kit, "AdaptPivotPanel");
  return collectConformanceTests(({ describe, it }) => {
    /**
     * The native pivot panel, and the row header it draws for a pivot table.
     */

    const FIELDS: PivotField[] = [
      { key: "region", label: "Region" },
      { key: "team", label: "Team" },
      { key: "amount", label: "Amount" },
    ];

    const part = (name: string) =>
      document.querySelector<HTMLElement>(kitSelector(name));

    describe("pivot panel", () => {
      it("names an aggregation in the table's language", async () => {
        const fixture = TestBed.createComponent(AdaptPivotPanel);
        document.body.append(fixture.nativeElement as HTMLElement);
        fixture.componentRef.setInput("fields", FIELDS);
        fixture.componentRef.setInput("config", {
          rows: ["region"],
          columns: [],
          measures: [{ key: "amount", agg: "sum" }],
        });
        fixture.componentRef.setInput("onChange", () => undefined);
        fixture.componentRef.setInput("labels", { selectionSum: "Summe" });
        fixture.autoDetectChanges();
        await fixture.whenStable();
        await fixture.whenStable();
        const panel = part("pivot-panel")!;
        const shown = [
          panel.textContent,
          ...[...panel.querySelectorAll("input")].map((input) => input.value),
        ].join(" ");
        // The measure's caption and the choice itself.
        expect(shown.match(/Summe/g)?.length).toBeGreaterThan(1);
        expect(shown).not.toMatch(/\bsum\b/);
        fixture.destroy();
      });

      it("opens with the aggregation a measure already has", async () => {
        const fixture = TestBed.createComponent(AdaptPivotPanel);
        document.body.append(fixture.nativeElement as HTMLElement);
        fixture.componentRef.setInput("fields", FIELDS);
        fixture.componentRef.setInput("config", {
          rows: ["region"],
          columns: [],
          measures: [{ key: "amount", agg: "avg" }],
        });
        fixture.componentRef.setInput("onChange", () => undefined);
        fixture.autoDetectChanges();
        await fixture.whenStable();
        await fixture.whenStable();
        const panel = part("pivot-panel")!;
        const chosen = [...panel.querySelectorAll("select")]
          .filter((select) => select.options[0]?.value !== "")
          .map((select) => select.value);
        // A native select, or the text a kit's own widget shows.
        if (chosen.length > 0) expect(chosen).toEqual(["avg"]);
        else {
          const shown = [
            panel.textContent,
            ...[...panel.querySelectorAll("input")].map((input) => input.value),
          ].join(" ");
          expect(shown).toMatch(/Average/);
          expect(shown).not.toMatch(/Sum/);
        }
        fixture.destroy();
      });

      it("keeps the focus on a field that moves, and in its zone when one goes", async () => {
        const fixture = TestBed.createComponent(AdaptPivotPanel);
        document.body.append(fixture.nativeElement as HTMLElement);
        let config: PivotConfig = {
          rows: ["region", "team", "amount"],
          columns: [],
          measures: [],
        };
        fixture.componentRef.setInput("fields", FIELDS);
        fixture.componentRef.setInput("config", config);
        fixture.componentRef.setInput("onChange", (next: PivotConfig) => {
          config = next;
          fixture.componentRef.setInput("config", next);
        });
        fixture.autoDetectChanges();
        await fixture.whenStable();
        await fixture.whenStable();
        const fields = () => [
          ...document.querySelectorAll<HTMLElement>(kitSelector("pivot-field")),
        ];
        // Each field ends with its move up, move down and remove buttons.
        const press = async (field: number, fromEnd: 1 | 2 | 3) => {
          const button = [...fields()[field]!.querySelectorAll("button")].at(
            -fromEnd
          )!;
          button.focus();
          expect(document.activeElement).toBe(button);
          button.click();
          await fixture.whenStable();
        };
        await press(0, 2);
        expect(config.rows).toEqual(["team", "region", "amount"]);
        await vi.waitFor(() => {
          expect(fields()[1]!.contains(document.activeElement)).toBe(true);
        });
        await press(1, 2);
        expect(config.rows).toEqual(["team", "amount", "region"]);
        // At the end of the zone, the button that moves it back takes over.
        await vi.waitFor(() => {
          const buttons = [...fields()[2]!.querySelectorAll("button")];
          expect(document.activeElement).toBe(buttons.at(-3));
        });
        await press(2, 1);
        expect(config.rows).toEqual(["team", "amount"]);
        await vi.waitFor(() => {
          expect(fields()[1]!.contains(document.activeElement)).toBe(true);
        });
        fixture.destroy();
      });
    });

    describe("pivot row header", () => {
      it("names the part and indents a nested line", () => {
        const result = pivot(
          [
            { team: "Alpha", region: "EU", amount: 10 },
            { team: "Beta", region: "US", amount: 30 },
          ],
          {
            rows: ["region", "team"],
            columns: [],
            measures: [{ key: "amount", agg: "sum" }],
          }
        );
        const model = pivotTableModel(result, { fields: FIELDS });
        const leaf = model.rows.find((row) => row.depth === 1)!;

        expect(model.columns[0]?.cell).toBe(AdaptPivotRowHeader);
        TestBed.resetTestingModule();
        TestBed.configureTestingModule({ imports: [AdaptPivotRowHeader] });
        const fixture = TestBed.createComponent(AdaptPivotRowHeader);
        fixture.componentRef.setInput("row", leaf);
        fixture.componentRef.setInput("column", model.columns[0]);
        fixture.detectChanges();
        const cell = part("pivot-row-header");

        expect(cell?.getAttribute("data-pivot-kind")).toBe("leaf");
        expect(cell?.style.paddingInlineStart).toBe("16px");
      });

      it("uses the label when there is no caption, and skips a bad indent", () => {
        TestBed.resetTestingModule();
        TestBed.configureTestingModule({ imports: [AdaptPivotRowHeader] });
        const fixture = TestBed.createComponent(AdaptPivotRowHeader);
        fixture.componentRef.setInput("row", {
          kind: "subtotal",
          label: "EU",
          depth: 0,
        });
        fixture.componentRef.setInput("column", {
          meta: { pivotIndent: "wide" },
        });
        fixture.detectChanges();

        expect(part("pivot-row-header")?.textContent).toBe("EU");
        expect(part("pivot-row-header")?.style.paddingInlineStart).toBe("");
      });
    });
  });
}
