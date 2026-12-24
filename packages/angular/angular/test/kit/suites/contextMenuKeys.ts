import type { AdaptTableFeature, ColumnDef } from "@adapttable/angular";
import {
  collectConformanceTests,
  type ConformanceTest,
} from "@adapttable/core/conformance";
import { Component } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { expect, vi } from "vitest";

import type { AngularKitUnderTest } from "../kit";

/**
 * The shared `contextMenuKeys.test.ts` suite: the keys of the open context
 * menu, in every Angular kit.
 *
 * @param kit - The kit under test.
 * @returns The tests, for the kit's runner to register.
 */
export function contextMenuKeysTests(
  kit: AngularKitUnderTest
): readonly ConformanceTest[] {
  const { Table: AdaptDataTable, kitSelector } = kit;
  const { contextMenu } = kit.features;
  return collectConformanceTests(({ describe, it, afterEach }) => {
    interface Row {
      id: string;
      name: string;
    }

    @Component({
      imports: [AdaptDataTable],
      template: `
        <adapt-data-table
          [data]="data"
          [columns]="columns"
          [rowKey]="rowKey"
          [urlSync]="false"
          [forceMobile]="false"
          [features]="features"
        />
      `,
    })
    class Host {
      readonly data: Row[] = [{ id: "1", name: "Ada" }];
      readonly columns: ColumnDef<Row>[] = [{ key: "name", header: "Name" }];
      readonly rowKey = (row: Row) => row.id;
      readonly features: readonly AdaptTableFeature[] = [
        contextMenu({
          items: () => [
            { key: "audit", label: "Audit", onSelect: vi.fn() },
            { key: "lock", label: "Lock", disabled: true, onSelect: vi.fn() },
            { key: "purge", label: "Purge", onSelect: vi.fn() },
          ],
        }),
      ];
    }

    const part = (name: string) =>
      document.querySelector<HTMLElement>(kitSelector(name));
    const focused = () => document.activeElement?.textContent.trim();
    const press = (key: string) =>
      document.activeElement!.dispatchEvent(
        new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true })
      );

    afterEach(() => {
      document.body.replaceChildren();
    });

    describe(`the context menu's keys (${kit.name} Angular)`, () => {
      it("walks past a blocked entry, round the ends, and closes on Escape", async () => {
        const fixture = TestBed.createComponent(Host);
        document.body.append(fixture.nativeElement as HTMLElement);
        fixture.autoDetectChanges();
        await fixture.whenStable();
        part("cell")!.dispatchEvent(
          new MouseEvent("contextmenu", { bubbles: true, cancelable: true })
        );
        await fixture.whenStable();
        await vi.waitFor(() => {
          expect(part("context-menu")!.contains(document.activeElement)).toBe(
            true
          );
        });
        const first = focused();
        press("End");
        expect(focused()).toBe("Purge");
        press("ArrowUp");
        expect(focused()).toBe("Audit");
        press("ArrowDown");
        expect(focused()).toBe("Purge");
        press("ArrowDown");
        expect(focused()).toBe(first);
        press("ArrowUp");
        expect(focused()).toBe("Purge");
        press("Home");
        expect(focused()).toBe(first);
        press("Escape");
        await fixture.whenStable();
        expect(part("context-menu")).toBeNull();
      });
    });
  });
}
