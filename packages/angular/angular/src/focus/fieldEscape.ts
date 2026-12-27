import { isComposingKey } from "@adapttable/core/binding";
import {
  afterNextRender,
  booleanAttribute,
  DestroyRef,
  Directive,
  ElementRef,
  inject,
  input,
  output,
} from "@angular/core";

/**
 * Makes a text field the innermost layer: while it holds something to undo,
 * an Escape pressed in it is the field's, and what stands around it closes on
 * the next one. A library's menu, dialog or drawer listens on the document,
 * often before the field hears the key; the window is where the field takes
 * it first. An Escape that belongs to a composing input method reaches the
 * input method alone.
 *
 * @public
 */
@Directive({ selector: "[adaptFieldEscape]" })
export class AdaptFieldEscape {
  /** Whether the field has something an Escape undoes. */
  readonly adaptFieldEscape = input(true, { transform: booleanAttribute });
  /** The field took an Escape. */
  readonly fieldEscape = output();

  constructor() {
    const field = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => {
      const view = field.ownerDocument.defaultView;
      if (!view) return;
      const take = (event: KeyboardEvent): void => {
        if (event.key !== "Escape" || event.composedPath()[0] !== field) return;
        if (isComposingKey(event)) {
          event.stopImmediatePropagation();
          return;
        }
        if (!this.adaptFieldEscape()) return;
        event.preventDefault();
        event.stopImmediatePropagation();
        this.fieldEscape.emit();
      };
      view.addEventListener("keydown", take, true);
      destroyRef.onDestroy(() => {
        view.removeEventListener("keydown", take, true);
      });
    });
  }
}
