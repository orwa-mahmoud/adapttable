import {
  collectConformanceTests,
  type ConformanceTest,
} from "@adapttable/core/conformance";
import { Component, signal } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { expect, vi } from "vitest";

import type { AngularKitUnderTest } from "../kit";

/**
 * The shared `commandPalette.test.ts` suite: behaviour every Angular kit shows.
 *
 * @param kit - The kit under test.
 * @returns The tests, for the kit's runner to register.
 */
export function commandPaletteTests(
  kit: AngularKitUnderTest
): readonly ConformanceTest[] {
  const { Table: AdaptDataTable, kitSelector } = kit;
  const { commandPalette } = kit.features;
  return collectConformanceTests(({ describe, it }) => {
    /**
     * The each kit command palette: the toolbar button, the dialog, and a command.
     */

    interface Row {
      id: string;
      name: string;
    }

    const ROWS: Row[] = [{ id: "1", name: "Ada" }];

    @Component({
      imports: [AdaptDataTable],
      template: `
        <adapt-data-table
          [data]="rows"
          [columns]="columns"
          [rowKey]="rowKey"
          [forceMobile]="false"
          [features]="features"
          [dir]="dir()"
        />
      `,
    })
    class Host {
      readonly rows = ROWS;
      readonly dir = signal<"ltr" | "rtl">("ltr");
      readonly columns = [
        { key: "name", header: "Name", accessor: (row: Row) => row.name },
      ];
      readonly rowKey = (row: Row) => row.id;
      readonly greeted = vi.fn();
      readonly features = [
        commandPalette({
          button: true,
          commands: [
            {
              key: "greet",
              label: "Greet",
              onSelect: () => {
                this.greeted();
              },
            },
          ],
        }),
      ];
    }

    const part = (name: string) =>
      document.querySelector<HTMLElement>(kitSelector(name));

    describe(`command palette (${kit.name} Angular)`, () => {
      it("reports open requests while a plain controlled false keeps the palette closed", async () => {
        const fixture = TestBed.createComponent(Host);
        const onOpenChange = vi.fn();
        fixture.componentInstance.features[0] = commandPalette({
          button: true,
          open: false,
          onOpenChange,
        });
        document.body.append(fixture.nativeElement);
        fixture.autoDetectChanges();
        await fixture.whenStable();
        const trigger = part("command-palette-button")!;
        trigger.click();
        await fixture.whenStable();
        expect(onOpenChange.mock.calls).toEqual([[true]]);
        expect(part("command-palette")).toBeNull();
        expect(trigger.getAttribute("aria-expanded")).toBe("false");
        fixture.destroy();
      });

      it("leaves the shortcut alone while its view is kept off the page", async () => {
        const fixture = TestBed.createComponent(Host);
        const element = fixture.nativeElement as HTMLElement;
        document.body.append(element);
        fixture.autoDetectChanges();
        await fixture.whenStable();
        const press = async () => {
          document.body.dispatchEvent(
            new KeyboardEvent("keydown", {
              key: "k",
              ctrlKey: true,
              bubbles: true,
              cancelable: true,
            })
          );
          await fixture.whenStable();
        };
        // What a route reuse strategy does as the reader goes elsewhere.
        element.remove();
        await press();
        document.body.append(element);
        await fixture.whenStable();
        expect(part("command-input")).toBeNull();
        await press();
        await vi.waitFor(() => {
          expect(part("command-input")).not.toBeNull();
        });
        fixture.destroy();
      });

      it("stays open while Escape drops a word an input method is composing", async () => {
        const fixture = TestBed.createComponent(Host);
        document.body.append(fixture.nativeElement);
        fixture.autoDetectChanges();
        await fixture.whenStable();
        part("command-palette-button")!.click();
        await fixture.whenStable();
        await vi.waitFor(() => {
          expect(part("command-input")).not.toBeNull();
        });
        const escape = async (isComposing: boolean) => {
          part("command-input")!.dispatchEvent(
            new KeyboardEvent("keydown", {
              key: "Escape",
              // Some dialogs read the code alone.
              keyCode: 27,
              isComposing,
              bubbles: true,
              cancelable: true,
            })
          );
          await fixture.whenStable();
        };
        await escape(true);
        expect(part("command-input")).not.toBeNull();
        await escape(false);
        await vi.waitFor(() => {
          expect(part("command-input")).toBeNull();
        });
        fixture.destroy();
      });
    });
  });
}
