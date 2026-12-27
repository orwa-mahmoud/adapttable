import { AdaptDataTable } from "@adapttable/ng-zorro";
import { columnMenu } from "@adapttable/ng-zorro/column-menu";
import { savedViews } from "@adapttable/ng-zorro/saved-views";
import { Component, input } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { afterEach, expect, it, vi } from "vitest";

const ROWS = [{ id: "1", name: "Ada" }];

@Component({
  imports: [AdaptDataTable],
  template: `
    <adapt-data-table
      [data]="rows"
      [columns]="columns"
      [rowKey]="rowKey"
      [features]="features"
      [dir]="dir()"
    />
  `,
})
class Host {
  readonly rows = ROWS;
  readonly columns = [{ key: "name", header: "Name" }];
  readonly rowKey = (row: { id: string }) => row.id;
  readonly features = [
    columnMenu(),
    savedViews({ storageKey: "views", storage: null }),
  ];
  readonly dir = input<"ltr" | "rtl">("ltr");
}

/** A phone 390px wide, a button near its left edge and a 374px panel. */
function phone(): void {
  vi.spyOn(document.documentElement, "clientWidth", "get").mockReturnValue(390);
  vi.spyOn(document.documentElement, "clientHeight", "get").mockReturnValue(
    844
  );
  vi.spyOn(window, "innerWidth", "get").mockReturnValue(390);
  vi.spyOn(window, "innerHeight", "get").mockReturnValue(844);
  vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(
    function (this: Element) {
      if (this.matches("button")) return new DOMRect(48, 100, 76, 32);
      if (this.matches(".cdk-overlay-pane")) return new DOMRect(0, 0, 374, 400);
      return new DOMRect(0, 0, 390, 844);
    }
  );
}

afterEach(() => {
  document.body.replaceChildren();
});

it.each(["column-menu-button", "views-button"])(
  "keeps the panel of %s whole and inside a phone's screen",
  async (name) => {
    phone();
    const fixture = TestBed.createComponent(Host);
    document.body.append(fixture.nativeElement as HTMLElement);
    fixture.autoDetectChanges();
    await fixture.whenStable();
    document
      .querySelector<HTMLElement>(`[data-adapttable-part="${name}"]`)!
      .click();
    await fixture.whenStable();
    const pane = document.querySelector<HTMLElement>(".cdk-overlay-pane")!;
    // The box around the panel is the screen, not the room beside the button.
    expect(pane.parentElement!.style.width).toBe("100%");
    // CDK holds the panel by the edge its placement names.
    const { left: start, right } = pane.style;
    const shift = Number.parseFloat(
      /translateX\((-?[\d.]+)px\)/.exec(pane.style.transform)?.[1] ?? "0"
    );
    const left =
      (right
        ? 390 - Number.parseFloat(right) - 374
        : Number.parseFloat(start)) + shift;
    expect(left).toBeGreaterThanOrEqual(0);
    expect(left + 374).toBeLessThanOrEqual(390);
  }
);
