/**
 * The selection bar that acts on the selected rows, drawn with NG-ZORRO
 * controls.
 */
import type { SelectionState } from "@adapttable/angular";
import {
  AdaptActionIcon,
  bulkActionErrorMessage,
  bulkActionItems,
  type BulkBarSlotProps,
  injectBulkBarRunner,
  offersAllMatching,
} from "@adapttable/angular/adapter";
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
} from "@angular/core";
import { NzAlertModule } from "ng-zorro-antd/alert";
import { NzButtonModule } from "ng-zorro-antd/button";
import { NzFlexModule } from "ng-zorro-antd/flex";
import { NzTooltipDirective } from "ng-zorro-antd/tooltip";
import { NzTypographyModule } from "ng-zorro-antd/typography";

/**
 * The selection bar: how many rows are selected, "select all matching"
 * across pages, clear, and one button per bulk action.
 *
 * @internal
 */
@Component({
  selector: "adapt-bulk-bar",
  imports: [
    AdaptActionIcon,
    NzAlertModule,
    NzButtonModule,
    NzFlexModule,
    NzTooltipDirective,
    NzTypographyModule,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: "./bulkActionBar.html",
})
export class AdaptBulkBar {
  /** The slot's props. */
  readonly props = input.required<BulkBarSlotProps<SelectionState>>();

  // The runner reads its options when an action runs, after the props
  // have arrived.
  protected readonly runner = injectBulkBarRunner(this.props);
  protected readonly ids = computed(() => [
    ...this.props().selection.selectedIds,
  ]);
  protected readonly banner = computed(() =>
    offersAllMatching(this.props().selection, this.props().total)
  );
  protected readonly errorMessage = computed(() =>
    bulkActionErrorMessage(this.runner.error())
  );
  protected readonly actions = computed(() =>
    bulkActionItems(this.props().bulkActions, this.ids())
  );

  protected run(
    action: BulkBarSlotProps<SelectionState>["bulkActions"][number]
  ): void {
    const { selection, total } = this.props();
    this.runner.run(
      action,
      this.ids(),
      selection.allMatching ? { allMatching: true, total } : undefined
    );
  }
}
