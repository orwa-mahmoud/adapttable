import {
  collectConformanceTests,
  type ConformanceTest,
} from "@adapttable/core/conformance";
import {
  Component,
  computed,
  signal,
  type TemplateRef,
  viewChild,
} from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { expect } from "vitest";

import { type AngularKitUnderTest, kitComponent } from "../kit";

/**
 * The shared `sidePanel.test.ts` suite: behaviour every Angular kit shows.
 *
 * @param kit - The kit under test.
 * @returns The tests, for the kit's runner to register.
 */
export function sidePanelTests(
  kit: AngularKitUnderTest
): readonly ConformanceTest[] {
  const { Table: AdaptDataTable, kitSelector } = kit;
  const { selection, sidePanel } = kit.features;
  const AdaptSidePanelFrame = kitComponent(kit, "AdaptSidePanelFrame");
  return collectConformanceTests(({ describe, it }) => {
    /**
     * The each kit side panel: a docked frame, its tabs, and the close control.
     */

    const part = (name: string) =>
      document.querySelector<HTMLElement>(kitSelector(name));

    describe("sidePanel", () => {
      it("is a feature", () => {
        expect(
          sidePanel({ panels: [], open: null, onOpenChange: () => undefined })
        ).toBeTruthy();
      });

      it("leaves the table where it is while the panel opens and closes", async () => {
        @Component({
          imports: [AdaptDataTable],
          template: `
            <adapt-data-table
              [data]="data"
              [columns]="columns"
              [rowKey]="rowKey"
              [features]="features()"
            />
          `,
        })
        class Host {
          readonly open = signal<string | null>(null);
          readonly data = [{ id: "1", name: "Amman" }];
          readonly columns = [
            { key: "name", accessor: (row: { name: string }) => row.name },
          ];
          readonly rowKey = (row: { id: string }) => row.id;
          readonly features = computed(() => [
            selection(),
            sidePanel({
              panels: [{ key: "notes", label: "Notes", content: "Notes" }],
              open: this.open(),
              onOpenChange: (key) => {
                this.open.set(key);
              },
            }),
          ]);
        }
        const fixture = TestBed.createComponent(Host);
        document.body.append(fixture.nativeElement as HTMLElement);
        fixture.autoDetectChanges();
        await fixture.whenStable();
        const box = part("row")!.querySelector<HTMLElement>(
          'input[type="checkbox"], [role="checkbox"]'
        )!;
        box.focus();
        expect(document.activeElement).toBe(box);

        fixture.componentInstance.open.set("notes");
        await fixture.whenStable();
        expect(part("side-panel")?.textContent).toContain("Notes");
        expect(document.activeElement).toBe(box);

        fixture.componentInstance.open.set(null);
        await fixture.whenStable();
        expect(part("side-panel")).toBeNull();
        expect(document.activeElement).toBe(box);
        document.body.replaceChildren();
      });
    });

    it("ties each table's tab to that table's own panel", async () => {
      @Component({
        imports: [AdaptDataTable],
        template: `
          @for (table of [1, 2]; track table) {
            <adapt-data-table
              [data]="[]"
              [columns]="columns"
              [rowKey]="rowKey"
              [features]="features"
            />
          }
        `,
      })
      class TwoTables {
        readonly columns = [{ key: "name" }];
        readonly rowKey = (row: { id: string }) => row.id;
        readonly features = [
          sidePanel({
            panels: [
              { key: "notes", label: "Notes", content: "Notes" },
              { key: "help", label: "Help", content: "Help" },
            ],
            open: "notes",
            onOpenChange: () => undefined,
          }),
        ];
      }
      const fixture = TestBed.createComponent(TwoTables);
      document.body.append(fixture.nativeElement as HTMLElement);
      fixture.autoDetectChanges();
      await fixture.whenStable();
      const panels = document.querySelectorAll(kitSelector("side-panel"));
      expect(panels).toHaveLength(2);
      for (const panel of panels) {
        const tab = panel.querySelector('[role="tab"][aria-selected="true"]')!;
        const body = document.getElementById(
          tab.getAttribute("aria-controls")!
        );
        expect(panel.contains(body)).toBe(true);
        expect(body?.getAttribute("aria-labelledby")).toBe(tab.id);
      }
      document.body.replaceChildren();
    });

    describe("AdaptSidePanelFrame", () => {
      it("outlets a body without a header, and nothing when both are absent", async () => {
        @Component({
          imports: [AdaptSidePanelFrame],
          template: `
            <ng-template #body>Only the body</ng-template>
            <adapt-side-panel-frame [props]="frameProps()" />
          `,
        })
        class FrameHost {
          readonly body = viewChild<TemplateRef<unknown>>("body");
          readonly withBody = signal(false);
          readonly frameProps = computed(() => ({
            side: "end" as const,
            body: this.withBody() ? this.body() : undefined,
          }));
        }
        const fixture = TestBed.createComponent(FrameHost);
        document.body.append(fixture.nativeElement);
        fixture.detectChanges();
        await fixture.whenStable();
        expect(part("side-panel")?.textContent).not.toContain("Only the body");

        fixture.componentInstance.withBody.set(true);
        fixture.detectChanges();
        await fixture.whenStable();
        expect(part("side-panel")?.textContent).toContain("Only the body");
      });
    });
  });
}
