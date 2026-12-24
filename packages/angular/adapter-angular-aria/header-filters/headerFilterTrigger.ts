/**
 * The funnel on a column's header: opens that column's filter field under
 * the header, and closes on an outside press or once a single-control write
 * finishes, when the table asks for that.
 */
import {
  AdaptIcon,
  AdaptUnderTrigger,
  type FilterHeaderControlProps,
  injectHeaderFilterTrigger,
} from "@adapttable/angular/adapter";
import { AdaptAutoFilterForm } from "@adapttable/angular-aria";
import { ChangeDetectionStrategy, Component, input } from "@angular/core";

/**
 * The funnel on a column's header: opens that column's filter field under
 * the header, and closes on an outside press or once a single-control write
 * finishes, when the table asks for that.
 *
 * @internal
 */
@Component({
  host: { class: "adapt-aria" },
  selector: "adapt-header-filter-trigger",
  imports: [AdaptAutoFilterForm, AdaptIcon, AdaptUnderTrigger],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @let p = props();
    <details
      data-adapttable-part="filter-header-trigger"
      style="position: relative; display: inline-block"
      [attr.data-adapttable-header-filter]="filter.overlay.sessionId"
      [open]="filter.overlay.open()"
      (toggle)="filter.overlay.setOpen($any($event.target).open)"
    >
      <summary
        #trigger
        style="list-style: none; cursor: pointer; display: inline-flex; align-items: center; padding: 2px"
        [attr.aria-label]="filter.caption()"
        aria-haspopup="dialog"
        [attr.data-active]="filter.active() ? '' : null"
      >
        <svg [adaptIcon]="filter.icon"></svg>
      </summary>
      @if (filter.overlay.open()) {
        <div
          [adaptUnderTrigger]="trigger"
          role="dialog"
          [attr.aria-label]="filter.caption()"
          data-adapttable-part="filter-header-cell"
          style="position: fixed; z-index: 10050; width: 20rem; max-width: calc(100vw - 16px); box-sizing: border-box; overflow-y: auto; padding: 0.5rem; background: Canvas; color: CanvasText; border: 1px solid color-mix(in srgb, currentColor 20%, transparent)"
        >
          <adapt-auto-filter-form
            [defs]="[p.def]"
            [source]="filter.source()"
            [labels]="p.labels"
            [registry]="filter.registry()"
          />
        </div>
      }
    </details>
  `,
})
export class AdaptHeaderFilterTrigger {
  /** The slot's props. */
  readonly props = input.required<FilterHeaderControlProps<unknown>>();

  /** The funnel's state, and its panel's. */
  protected readonly filter = injectHeaderFilterTrigger(this.props);
}
