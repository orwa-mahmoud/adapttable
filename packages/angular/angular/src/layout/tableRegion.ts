/**
 * The flex row a side panel sits in, beside the table's body, under the
 * selector every kit's table uses.
 */
import {
  ChangeDetectionStrategy,
  Component,
  input,
  type TemplateRef,
} from "@angular/core";

import { AdaptSidePanelLayout } from "./sidePanelChrome";

/**
 * Place a panel beside the table body.
 *
 * @public
 */
@Component({
  selector: "adapt-table-region",
  imports: [AdaptSidePanelLayout],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <adapt-side-panel-layout
      [panel]="panel()"
      [side]="side()"
      [reserved]="reserved()"
    >
      <ng-content />
    </adapt-side-panel-layout>
  `,
})
export class AdaptTableRegion {
  /** The panel beside the body. Absent, the body stands alone. */
  readonly panel = input<TemplateRef<unknown>>();
  /** Which edge the panel sits on. */
  readonly side = input<"start" | "end">("end");
  /** Keeps the region while no panel is open. */
  readonly reserved = input(false);
}
