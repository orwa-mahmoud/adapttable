import {
  restoreFocusSoon,
  type RowMoveMenuSlotProps,
} from "@adapttable/core/binding";
import {
  afterNextRender,
  Directive,
  effect,
  ElementRef,
  inject,
  Injector,
  input,
} from "@angular/core";

import { closeOnEscape } from "../focus/dismiss";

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
  private readonly injector = inject(Injector);
  /** The question already answered, until the menu opens again. */
  private answered: RowMoveMenuSlotProps["confirmation"];

  constructor() {
    effect((onCleanup) => {
      const { confirmation } = this.adaptNativeMoveMenu();
      if (!confirmation) return;
      this.details.open = true;
      const onKeyDown = (event: KeyboardEvent): void => {
        if (event.key !== "Escape") return;
        event.preventDefault();
        this.finish(confirmation.onCancel);
      };
      document.addEventListener("keydown", onKeyDown);
      onCleanup(() => {
        document.removeEventListener("keydown", onKeyDown);
      });
    });
  }

  /** Move to a chosen destination: the menu stays only to ask about it. */
  choose(select: () => void): void {
    select();
    afterNextRender(
      () => {
        if (!this.adaptNativeMoveMenu().confirmation)
          this.finish(() => undefined);
      },
      { injector: this.injector }
    );
  }

  /** Escape closes an open list of destinations and goes no further. */
  protected dismiss(event: Event): void {
    if (!this.details.open || this.adaptNativeMoveMenu().confirmation) return;
    closeOnEscape(event, () => {
      this.finish(() => undefined);
    });
  }

  /** A question the menu closes on is answered no. */
  protected toggled(): void {
    const { confirmation } = this.adaptNativeMoveMenu();
    if (this.details.open) this.answered = undefined;
    else if (confirmation && confirmation !== this.answered) {
      this.answered = confirmation;
      confirmation.onCancel();
    }
  }

  /** Give an answer, close the menu and hand the focus back. */
  finish(answer: () => void): void {
    const { confirmation } = this.adaptNativeMoveMenu();
    if (!confirmation || confirmation !== this.answered) {
      this.answered = confirmation;
      answer();
    }
    this.details.open = false;
    const summary = this.details.querySelector("summary");
    queueMicrotask(() => {
      restoreFocusSoon(summary);
    });
  }
}
