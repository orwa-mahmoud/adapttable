import type { ColumnDef } from "@adapttable/angular";
import { sparklineColumn } from "@adapttable/angular/sparkline";
import {
  collectConformanceTests,
  type ConformanceTest,
} from "@adapttable/core/conformance";
import { Component } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { expect } from "vitest";

import type { AngularKitUnderTest } from "../kit";

/**
 * The shared `sparkline.test.ts` suite: a table draws a chart column the way
 * it was declared.
 *
 * @param kit - The kit under test.
 * @returns The tests, for the kit's runner to register.
 */
export function sparklineTests(
  kit: AngularKitUnderTest
): readonly ConformanceTest[] {
  const { Table: AdaptDataTable } = kit;
  return collectConformanceTests(({ it }) => {
    interface Service {
      id: string;
      requests: number[];
    }

    @Component({
      imports: [AdaptDataTable],
      template: `
        <adapt-data-table
          [data]="services"
          [columns]="columns"
          [rowKey]="rowKey"
          [urlSync]="false"
          [forceMobile]="false"
        />
      `,
    })
    class ServiceHost {
      readonly services: Service[] = [
        { id: "api", requests: [20, 26, 19, 34, 42] },
      ];
      readonly columns: ColumnDef<Service>[] = [
        sparklineColumn<Service>({
          key: "requests",
          header: "Requests",
          values: (row) => row.requests,
          kind: "area",
          width: 100,
          height: 32,
          color: "red",
          label: (values, row) => `${row.id}: ${String(values.length)} days`,
        }),
      ];
      readonly rowKey = (row: Service) => row.id;
    }

    it(`draws a chart column with its kind, size, colour and label (${kit.name})`, async () => {
      const fixture = TestBed.createComponent(ServiceHost);
      document.body.append(fixture.nativeElement as HTMLElement);
      fixture.autoDetectChanges();
      await fixture.whenStable();
      const drawn = document.querySelector(
        'svg[data-adapttable-part="sparkline"]'
      );
      expect(drawn?.getAttribute("data-kind")).toBe("area");
      expect(drawn?.getAttribute("width")).toBe("100");
      expect(drawn?.getAttribute("height")).toBe("32");
      expect(drawn?.getAttribute("aria-label")).toBe("api: 5 days");
      expect(drawn?.querySelector("path")?.getAttribute("fill")).toBe("red");
      fixture.destroy();
      (fixture.nativeElement as HTMLElement).remove();
    });
  });
}
