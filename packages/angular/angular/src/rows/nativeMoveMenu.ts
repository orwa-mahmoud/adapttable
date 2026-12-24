import { type RowMoveMenuSlotProps } from "@adapttable/core/binding";
import { Directive, effect, ElementRef, inject, input } from "@angular/core";

import { closeOnEscape } from "../focus/dismiss";
import { injectRowMoveMenuSession } from "./rowMoveMenuSession";

/**
 * A row's move menu as a native `<details>`, for a kit with no menu of its
 * own. A question about the move opens it, Escape or a close answers no, and
 * either answer closes it back onto its summary. So do Escape and a chosen
 * destination while nothing is asked.
 *
 * @public
 */
@Directive({
  selector: "details[adaptNativeMoveMenu]",
  exportAs: "adaptNativeMoveMenu",
  host: {
    "(keydown.escape)": "dismiss($event)",
    "(toggle)": "toggled()",
  },
})
export class AdaptNativeMoveMenu {
  /** The menu's props. */
  readonly adaptNativeMoveMenu = input.required<RowMoveMenuSlotProps>();

  private readonly details =
    inject<ElementRef<HTMLDetailsElement>>(ElementRef).nativeElement;
  private readonly session = injectRowMoveMenuSession({
    props: this.adaptNativeMoveMenu,
    close: () => {
      this.details.open = false;
    },
    trigger: () => this.details.querySelector("summary"),
  });

  /** Move to a chosen destination: the menu stays only to ask about it. */
  readonly choose = this.session.select;

  constructor() {
    effect(() => {
      if (this.adaptNativeMoveMenu().confirmation) this.details.open = true;
    });
  }

  /** Escape closes an open list of destinations and goes no further. */
  protected dismiss(event: Event): void {
    if (!this.details.open || this.adaptNativeMoveMenu().confirmation) return;
    closeOnEscape(event, () => {
      this.finish(() => undefined);
    });
  }

  protected toggled(): void {
    this.session.openChanged(this.details.open);
  }

  /** Give an answer, close the menu and hand the focus back. */
  finish(answer: () => void): void {
    this.session.finish(answer);
  }
}
