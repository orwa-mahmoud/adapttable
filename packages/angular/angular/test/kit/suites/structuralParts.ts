import { type ColumnDef } from "@adapttable/angular";
import {
  collectConformanceTests,
  type ConformanceTest,
} from "@adapttable/core/conformance";
import { Component, input } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { expect } from "vitest";

import type { AngularKitUnderTest } from "../kit";

/**
 * The shared `structural-parts.test.ts` suite: behaviour every Angular kit shows.
 *
 * @param kit - The kit under test.
 * @returns The tests, for the kit's runner to register.
 */
export function structuralPartsTests(
  kit: AngularKitUnderTest
): readonly ConformanceTest[] {
  const { Table: AdaptDataTable, kitSelector } = kit;
  return collectConformanceTests(({ describe, it }) => {
    /** The structural contract every kit's rendered table carries. */
    const STRUCTURAL_PARTS = [
      "table",
      "thead",
      "tbody",
      "row",
      "header-cell",
      "cell",
      "toolbar",
    ] as const;

    interface Person {
      readonly id: string;
      readonly name: string;
    }

    @Component({
      imports: [AdaptDataTable],
      template: `
        <adapt-data-table
          [data]="data"
          [columns]="columns"
          [rowKey]="rowKey"
          [urlSync]="false"
        />
      `,
    })
    class Host {
      readonly data: Person[] = [{ id: "ada", name: "Ada" }];
      readonly columns: ColumnDef<Person>[] = [
        { key: "name", header: "Name", sortable: true },
      ];
      readonly rowKey = (row: Person): string => row.id;
    }

    @Component({
      imports: [AdaptDataTable],
      template: `
        <adapt-data-table
          [data]="data"
          [columns]="columns"
          [rowKey]="rowKey"
          [paginationMode]="mode()"
          [forceMobile]="mobile()"
          [defaults]="{ limit: 10 }"
          [urlSync]="false"
        />
      `,
    })
    class ControlsHost {
      readonly mode = input<"paged" | "infinite">("paged");
      readonly mobile = input(false);
      readonly data: Person[] = Array.from({ length: 25 }, (_, index) => ({
        id: String(index),
        name: `Person ${String(index)}`,
      }));
      readonly columns: ColumnDef<Person>[] = [
        { key: "name", header: "Name", sortable: true },
      ];
      readonly rowKey = (row: Person): string => row.id;
    }

    describe("control parts", () => {
      it.each([
        {
          mode: "paged",
          mobile: false,
          parts: [
            "sort-button",
            "rows-per-page",
            "page-prev",
            "page-number",
            "page-next",
          ],
        },
        {
          mode: "infinite",
          mobile: true,
          parts: ["sort-select", "load-more", "load-more-button"],
        },
      ] as const)(
        "names the $mode table's controls by their public parts",
        async ({ mode, mobile, parts }) => {
          const fixture = TestBed.createComponent(ControlsHost);
          fixture.componentRef.setInput("mode", mode);
          fixture.componentRef.setInput("mobile", mobile);
          fixture.autoDetectChanges();
          await fixture.whenStable();
          const root = fixture.nativeElement as HTMLElement;
          expect(
            parts.filter(
              (part) =>
                root.querySelector(`[data-adapttable-part="${part}"]`) === null
            )
          ).toEqual([]);
        }
      );
    });

    describe("structural parts", () => {
      it("renders every structural part on the desktop table", async () => {
        const fixture = TestBed.createComponent(Host);
        fixture.autoDetectChanges();
        await fixture.whenStable();
        const root = fixture.nativeElement as HTMLElement;
        const rendered = STRUCTURAL_PARTS.filter(
          (part) => root.querySelector(kitSelector(part)) !== null
        );
        expect(rendered).toEqual([...STRUCTURAL_PARTS]);
      });
    });
  });
}
