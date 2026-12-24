import {
  restoreFocusSoon,
  type RowMoveMenuSlotProps,
} from "@adapttable/core/binding";
import { Directive, effect, ElementRef, inject, input } from "@angular/core";

/**
 * A row's move menu as a native `<details>`, for a kit with no menu of its
 * own. A question about the move opens it, Escape answers no, and either
 * answer closes it back onto its summary.
 *
 * @public
 */
@Directive({
  selector: "details[adaptNativeMoveMenu]",
  exportAs: "adaptNativeMoveMenu",
})
export class AdaptNativeMoveMenu {
  /** The menu's props. */
  readonly adaptNativeMoveMenu = input.required<RowMoveMenuSlotProps>();

  private readonly details =
    inject<ElementRef<HTMLDetailsElement>>(ElementRef).nativeElement;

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

  /** Give an answer, close the menu and hand the focus back. */
  finish(answer: () => void): void {
    answer();
    this.details.open = false;
    const summary = this.details.querySelector("summary");
    queueMicrotask(() => {
      restoreFocusSoon(summary);
    });
  }
}
