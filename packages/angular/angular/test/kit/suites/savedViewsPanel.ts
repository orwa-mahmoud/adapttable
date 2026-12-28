import { type SavedView, type TableLabels } from "@adapttable/angular";
import { defaultLabels } from "@adapttable/angular/adapter";
import {
  collectConformanceTests,
  type ConformanceTest,
} from "@adapttable/core/conformance";
import { Component, signal, type TemplateRef, viewChild } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { expect, vi } from "vitest";

import { type AngularKitUnderTest, kitComponent } from "../kit";

/**
 * The shared `savedViewsPanel.test.ts` suite: behaviour every Angular kit shows.
 *
 * @param kit - The kit under test.
 * @returns The tests, for the kit's runner to register.
 */
export function savedViewsPanelTests(
  kit: AngularKitUnderTest
): readonly ConformanceTest[] {
  const { kitSelector } = kit;
  const AdaptSavedViewsPanel = kitComponent(kit, "AdaptSavedViewsPanel");
  return collectConformanceTests(({ describe, it }) => {
    /**
     * The native saved-views panel: the parts, and the actions each row offers.
     */

    const VIEWS: readonly SavedView[] = [
      { name: "Mine", search: "t.q=a" },
      { name: "Team", search: "t.q=b", isDefault: true },
      { name: "Shared", search: "t.q=c", readOnly: true },
    ];

    @Component({
      imports: [AdaptSavedViewsPanel],
      template: `
        <ng-template #note>Kept from last year.</ng-template>
        <adapt-saved-views-panel
          [views]="views()"
          [onApply]="onApply"
          [onRename]="onRename"
          [onMove]="onMove"
          [onSetDefault]="onSetDefault"
          [onRemove]="onRemove"
          [labels]="labels()"
          [footer]="footer()"
          [className]="className()"
          [error]="error()"
        />
      `,
    })
    class Host {
      readonly views = signal<readonly SavedView[]>(VIEWS);
      readonly labels = signal<Partial<TableLabels> | undefined>(undefined);
      readonly footer = signal<TemplateRef<unknown> | string | undefined>(
        "Upgraded on load."
      );
      readonly className = signal<string | undefined>("views");
      readonly error = signal<unknown>(undefined);
      readonly onApply = vi.fn<(name: string) => void>();
      readonly onRename = vi.fn<(from: string, to: string) => void>();
      readonly onMove = vi.fn<(name: string, delta: number) => void>();
      readonly onSetDefault = vi.fn<(name: string) => void>();
      readonly onRemove = vi.fn<(name: string) => void>();
      private readonly note = viewChild.required<TemplateRef<unknown>>("note");

      useNote(): void {
        this.footer.set(this.note());
      }
    }

    function mount(): {
      host: Host;
      root: HTMLElement;
      detect: () => void;
    } {
      const fixture = TestBed.createComponent(Host);
      fixture.detectChanges();
      return {
        host: fixture.componentInstance,
        root: fixture.nativeElement as HTMLElement,
        detect: () => {
          fixture.detectChanges();
        },
      };
    }

    function part(root: ParentNode, name: string): HTMLElement | null {
      return root.querySelector<HTMLElement>(kitSelector(name));
    }

    describe("AdaptSavedViewsPanel", () => {
      it("shows the empty message, a template footer, and a custom title", () => {
        const { root, host, detect } = mount();
        host.views.set([]);
        host.labels.set({ savedViews: "Library" });
        host.footer.set(undefined);
        detect();
        expect(part(root, "saved-view-row")).toBeNull();
        expect(part(root, "saved-views-footer")).toBeNull();
        expect(root.textContent?.match(/Library/g)?.length).toBeGreaterThan(1);

        host.useNote();
        detect();
        expect(part(root, "saved-views-footer")?.textContent).toContain(
          "Kept from last year."
        );
      });

      it("says a change was not kept while the views carry an error", () => {
        const { root, host, detect } = mount();
        const alert = () => root.querySelector<HTMLElement>('[role="alert"]');
        expect(alert()).toBeNull();

        host.error.set(new Error("QuotaExceededError"));
        detect();
        expect(alert()?.textContent.trim()).toBe(defaultLabels.savedViewsError);
        expect(root.textContent).not.toContain("QuotaExceededError");
        expect(root.textContent).toContain("Mine");

        host.error.set(undefined);
        detect();
        expect(alert()).toBeNull();
      });

      it("keeps the focus on a view that moves, as far as it goes", async () => {
        const { host, root, detect } = mount();
        document.body.append(root);
        host.onMove.mockImplementation((name, delta) => {
          host.views.update((views) => {
            const next = [...views];
            const at = next.findIndex((view) => view.name === name);
            next.splice(at + delta, 0, ...next.splice(at, 1));
            return next;
          });
        });
        const rowOf = (name: string) =>
          [
            ...root.querySelectorAll<HTMLElement>(
              '[data-adapttable-part="saved-view-row"]'
            ),
          ].find((row) => row.textContent.includes(name))!;
        const move = async (name: string, label: string) => {
          const button = [
            ...rowOf(name).querySelectorAll<HTMLButtonElement>("button"),
          ].find((entry) => entry.getAttribute("aria-label")?.includes(label))!;
          button.focus();
          button.click();
          detect();
          await vi.waitFor(() => {
            expect(rowOf(name).contains(document.activeElement)).toBe(true);
          });
          return document.activeElement?.getAttribute("aria-label");
        };
        expect(await move("Mine", defaultLabels.moveViewDown)).toContain(
          defaultLabels.moveViewDown
        );
        // At the end of the list the view can only go back.
        expect(await move("Mine", defaultLabels.moveViewDown)).toContain(
          defaultLabels.moveViewUp
        );
        expect(await move("Mine", defaultLabels.moveViewUp)).toContain(
          defaultLabels.moveViewUp
        );
        root.remove();
      });

      it("renames on Enter, but not on the one that picks a composed word", () => {
        const { root, host, detect } = mount();
        root
          .querySelector<HTMLElement>('[aria-label="Rename view: Mine"]')!
          .click();
        detect();
        const field = root.querySelector<HTMLInputElement>("input")!;
        field.value = "Ours";
        field.dispatchEvent(new Event("input", { bubbles: true }));
        detect();
        const press = (key: string, isComposing: boolean) => {
          field.dispatchEvent(
            new KeyboardEvent("keydown", { key, isComposing, bubbles: true })
          );
          detect();
        };
        press("Enter", true);
        press("Escape", true);
        expect(host.onRename).not.toHaveBeenCalled();
        expect(root.contains(field)).toBe(true);
        press("Enter", false);
        expect(host.onRename).toHaveBeenCalledExactlyOnceWith("Mine", "Ours");
      });

      it("keeps the field open while the new name is in use", () => {
        const { root, host, detect } = mount();
        root
          .querySelector<HTMLElement>('[aria-label="Rename view: Mine"]')!
          .click();
        detect();
        const field = () => root.querySelector<HTMLInputElement>("input");
        const submit = (name: string) => {
          field()!.value = name;
          field()!.dispatchEvent(new Event("input", { bubbles: true }));
          detect();
          field()!.dispatchEvent(
            new KeyboardEvent("keydown", { key: "Enter", bubbles: true })
          );
          detect();
        };
        submit("Team");
        expect(host.onRename).not.toHaveBeenCalled();
        expect(field()?.value).toBe("Team");
        expect(root.textContent).toContain(defaultLabels.viewNameTaken);
        submit("Ours");
        expect(host.onRename).toHaveBeenCalledExactlyOnceWith("Mine", "Ours");
        expect(field()).toBeNull();
        expect(root.textContent).not.toContain(defaultLabels.viewNameTaken);
      });

      it("ends a rename on Escape before a layer around the panel hears it", () => {
        // A library's dialog closes from a capturing listener on the document.
        const layer = vi.fn();
        const listen = (event: KeyboardEvent) => {
          if (event.key === "Escape") layer();
        };
        document.addEventListener("keydown", listen, true);
        try {
          const { root, host, detect } = mount();
          root
            .querySelector<HTMLElement>('[aria-label="Rename view: Mine"]')!
            .click();
          detect();
          const field = root.querySelector<HTMLInputElement>("input")!;
          const escape = (target: Element, keyCode = 27) => {
            target.dispatchEvent(
              new KeyboardEvent("keydown", {
                key: "Escape",
                keyCode,
                bubbles: true,
                cancelable: true,
              })
            );
            detect();
          };
          escape(field, 229);
          expect(root.contains(field)).toBe(true);
          expect(layer).not.toHaveBeenCalled();
          escape(field);
          expect(root.querySelector("input")).toBeNull();
          expect(layer).not.toHaveBeenCalled();
          escape(part(root, "saved-view-row")!);
          expect(layer).toHaveBeenCalledOnce();
          expect(host.onRename).not.toHaveBeenCalled();
        } finally {
          document.removeEventListener("keydown", listen, true);
        }
      });
    });
  });
}
