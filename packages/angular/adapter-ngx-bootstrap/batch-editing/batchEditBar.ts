// Generated from the ng-bootstrap kit's file by scripts/angular-bootstrap-shared.mjs. Edit that one.
/**
 * Native batch-edit bar — the kit fill for {@link BATCH_EDIT_BAR}.
 */
import {
  AdaptBatchEditBarChrome,
  AdaptBootstrapBatchEditButton,
  type BatchEditBarProps,
  type BatchEditBarSlots,
} from "@adapttable/angular/adapter";
import { ChangeDetectionStrategy, Component, input } from "@angular/core";

/**
 * The bar that saves or discards a batch of edits.
 *
 * @public
 */
@Component({
  selector: "adapt-batch-edit-bar",
  imports: [AdaptBatchEditBarChrome],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: "display: contents" },
  template: `
    @let p = props();
    <adapt-batch-edit-bar-chrome
      [batch]="p.batch"
      [contested]="p.contested ?? false"
      [labels]="p.labels"
      [className]="p.className"
      [buttonClassName]="p.buttonClassName"
      [slots]="slots"
    />
  `,
})
export class AdaptBatchEditBar<TRow> {
  /** Slot props from the table's batch-edit-bar fill. */
  readonly props = input.required<BatchEditBarProps<TRow>>();
  protected readonly slots: BatchEditBarSlots = {
    Button: AdaptBootstrapBatchEditButton,
  };
}
