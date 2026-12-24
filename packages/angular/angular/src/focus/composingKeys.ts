import { isComposingKey } from "@adapttable/core/binding";
import {
  afterNextRender,
  DestroyRef,
  Directive,
  ElementRef,
  inject,
} from "@angular/core";

/**
 * Leaves the keys of an input method to it while the element is drawn. A
 * library closes its panel on any Escape, also on one that drops a word being
 * composed inside, and some listen on the document before the panel hears of
 * it: the window is where a key can still be held back from all of them.
 *
 * @public
 */
@Directive({ selector: "[adaptComposingKeys]" })
export class AdaptComposingKeys {
  constructor() {
    const panel = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => {
      const view = panel.ownerDocument.defaultView;
      if (!view) return;
      const hold = (event: KeyboardEvent): void => {
        if (
          isComposingKey(event) &&
          event.target instanceof Node &&
          panel.contains(event.target)
        )
          event.stopPropagation();
      };
      view.addEventListener("keydown", hold, true);
      destroyRef.onDestroy(() => {
        view.removeEventListener("keydown", hold, true);
      });
    });
  }
}
