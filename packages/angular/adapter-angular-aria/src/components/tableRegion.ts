/**
 * The flex row a side panel sits in, beside the table's body.
 *
 * The row itself is {@link AdaptSidePanelLayout}. This keeps the selector
 * the table already uses.
 */
import { AdaptSidePanelLayout } from "@adapttable/angular/adapter";
import {
  ChangeDetectionStrategy,
  Component,
  input,
  type InputSignal,
  type TemplateRef,
} from "@angular/core";

/**
 * Place a panel beside the table body.
 *
 * @public
 */
@Component({
  host: { class: "adapt-aria" },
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
  readonly side: InputSignal<"start" | "end"> = input<"start" | "end">("end");
  /** Keeps the region while no panel is open. */
  readonly reserved = input(false);
}
