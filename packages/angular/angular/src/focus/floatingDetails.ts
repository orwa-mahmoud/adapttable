import { floatMenu, type PlaceFloatingMenu } from "@adapttable/core/binding";
import {
  afterNextRender,
  booleanAttribute,
  Directive,
  ElementRef,
  inject,
  input,
  type OnDestroy,
} from "@angular/core";

import { closeOnEscape } from "./dismiss";

/**
 * A native `<details>` in a table cell whose content opens above the table, at
 * its summary's start edge: in the cell a short scroll box would clip it and
 * the cells beside it would cover it. A press outside closes it.
 *
 * @public
 */
@Directive({
  selector: "details[adaptFloatingDetails]",
  exportAs: "adaptFloatingDetails",
  host: { "(toggle)": "follow()" },
})
export class AdaptFloatingDetails implements OnDestroy {
  /** What the summary opens. Its own style makes it `position: fixed`. */
  readonly adaptFloatingDetails = input.required<HTMLElement>();
  /** The kit's placement, which lines an overlay up with its trigger's end. */
  readonly place = input.required<PlaceFloatingMenu>();
  /** Keep the content at least as wide as the summary. */
  readonly matchWidth = input(false, { transform: booleanAttribute });

  private readonly details =
    inject<ElementRef<HTMLDetailsElement>>(ElementRef).nativeElement;
  /** Ends the open content's float. */
  private settle: (() => void) | undefined;

  constructor() {
    // A reader may open a server's page before Angular listens to it.
    if (this.details.open)
      afterNextRender(() => {
        this.follow();
      });
  }

  /** Close it on Escape, back on its summary. */
  dismiss(event: Event): void {
    if (!this.details.open) return;
    closeOnEscape(event, () => {
      this.details.open = false;
      this.details.querySelector("summary")?.focus();
    });
  }

  protected follow(): void {
    this.settle?.();
    this.settle = undefined;
    if (!this.details.open) return;
    const place = this.place();
    this.settle = floatMenu(
      this.details,
      this.adaptFloatingDetails(),
      (content, trigger, dir) => {
        if (this.matchWidth())
          content.style.minWidth = `${String(trigger.offsetWidth)}px`;
        // The start edge is the end edge of the other direction.
        place(content, trigger, dir === "rtl" ? "ltr" : "rtl");
      }
    );
  }

  ngOnDestroy(): void {
    this.settle?.();
  }
}
