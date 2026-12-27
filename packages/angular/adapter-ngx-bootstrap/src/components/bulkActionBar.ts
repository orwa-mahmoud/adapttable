// Generated from the ng-bootstrap kit's file by scripts/angular-bootstrap-shared.mjs. Edit that one.
/**
 * The selection bar that acts on the selected rows, drawn with native
 * elements.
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

import { DANGER_BUTTON_STYLE } from "./dangerStyle";
import { AdaptTooltip } from "./kitTooltip";

/**
 * The selection bar: how many rows are selected, "select all matching"
 * across pages, clear, and one button per bulk action.
 *
 * @internal
 */
@Component({
  selector: "adapt-bulk-bar",
  imports: [AdaptActionIcon, AdaptTooltip],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @let p = props();
    @let s = p.selection;
    @if (s.selectedCount > 0) {
      <div data-adapttable-part="bulk-bar">
        <output>{{
          p.labels.selectedCount(s.allMatching ? p.total : s.selectedCount)
        }}</output>
        @if (banner()) {
          <div data-adapttable-part="select-all-banner">
            <span role="status" data-adapttable-part="select-all-text">{{
              s.allMatching
                ? p.labels.allMatchingSelected(p.total)
                : p.labels.pageSelected(s.visibleIds.length)
            }}</span>
            <button
              class="btn btn-outline-secondary btn-sm"
              type="button"
              data-adapttable-part="select-all-button"
              (click)="s.allMatching ? runner.clear() : s.selectAllMatching()"
            >
              {{
                s.allMatching
                  ? p.labels.clearAll
                  : p.labels.selectAllMatching(p.total)
              }}
            </button>
          </div>
        }
        <button
          class="btn btn-outline-secondary btn-sm"
          type="button"
          [disabled]="runner.pending() !== null"
          (click)="runner.clear()"
        >
          {{ p.labels.clearAll }}
        </button>
        @for (action of actions(); track action.action.key) {
          <span
            [adaptTooltip]="action.reason"
            [style.display]="action.reason ? 'inline-flex' : 'contents'"
          >
            <button
              class="btn btn-outline-secondary btn-sm"
              type="button"
              data-adapttable-part="bulk-button"
              [attr.title]="action.reason ?? null"
              [attr.data-color]="action.action.color ?? null"
              [style]="action.danger ? dangerButton : null"
              [disabled]="
                action.reason !== undefined || runner.pending() !== null
              "
              (click)="run(action.action)"
            >
              @if (action.icon; as icon) {
                <adapt-action-icon [icon]="icon" />
              }
              {{ action.action.label }}
            </button>
          </span>
        }
        @if (errorMessage(); as message) {
          <span data-adapttable-part="bulk-error" role="alert">{{
            p.labels.errorTitle + ": " + message
          }}</span>
        }
      </div>
    }
  `,
})
export class AdaptBulkBar {
  /** The slot's props. */
  readonly props = input.required<BulkBarSlotProps<SelectionState>>();

  protected readonly dangerButton = DANGER_BUTTON_STYLE;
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
