import type { Attrs } from "@adapttable/angular";
import { Directive, input } from "@angular/core";

/**
 * What a kit's selection checkbox is given: in the header, on a row and on a
 * card. The kit draws the box; `withSelectionCheckbox` brings it to the table.
 *
 * @public
 */
@Directive({})
export abstract class AdaptSelectionCheckboxHost {
  /** The checkbox's name, state and toggle. */
  readonly attrs = input.required<Attrs>();
  /** The host's own class for the checkbox of a card. */
  readonly className = input<string>();
  /** Whether it stands on a card, where it takes a whole fingertip. */
  readonly card = input(false);
}
