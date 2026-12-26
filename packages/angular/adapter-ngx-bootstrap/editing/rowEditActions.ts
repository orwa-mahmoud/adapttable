// Generated from the ng-bootstrap kit's file by scripts/angular-bootstrap-shared.mjs. Edit that one.
/**
 * Native row-edit actions — the kit fill for {@link ROW_EDIT_ACTIONS}.
 */
import {
  AdaptBootstrapRowEditButton,
  AdaptRowEditActionsChrome,
  type RowEditActionsProps,
  type RowEditActionsSlots,
} from "@adapttable/angular/adapter";
import { ChangeDetectionStrategy, Component, input } from "@angular/core";

/**
 * Edit, save and cancel for one row.
 *
 * @public
 */
@Component({
  selector: "adapt-row-edit-actions",
  imports: [AdaptRowEditActionsChrome],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: "display: contents" },
  template: `
    @let p = props();
    <adapt-row-edit-actions-chrome
      [rowEditing]="p.rowEditing"
      [row]="p.row"
      [rowId]="p.rowId"
      [labels]="p.labels"
      [className]="p.className"
      [buttonClassName]="p.buttonClassName"
      [icons]="p.icons"
      [conflict]="p.conflict"
      [showBegin]="p.showBegin ?? true"
      [slots]="slots"
    />
  `,
})
export class AdaptRowEditActions<TRow> {
  /** Slot props from the table's row-edit-actions fill. */
  readonly props = input.required<RowEditActionsProps<TRow>>();
  /** The required button slot, without exposing the private implementation. */
  protected readonly slots: RowEditActionsSlots = {
    Button: AdaptBootstrapRowEditButton,
  };
}
