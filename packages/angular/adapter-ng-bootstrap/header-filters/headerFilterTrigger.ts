/**
 * The funnel on a column's header: opens that column's filter field under
 * the header, and closes on an outside press or once a single-control write
 * finishes, when the table asks for that.
 */
import {
  AdaptComposingKeys,
  AdaptIcon,
  type FilterHeaderControlProps,
  injectHeaderFilterTrigger,
} from "@adapttable/angular/adapter";
import {
  AdaptAutoFilterForm,
  ɵbootstrapPopperOptions as bootstrapPopperOptions,
} from "@adapttable/ng-bootstrap";
import { ChangeDetectionStrategy, Component, input } from "@angular/core";
import {
  NgbDropdown,
  NgbDropdownMenu,
  NgbDropdownToggle,
} from "@ng-bootstrap/ng-bootstrap/dropdown";

/**
 * The binding controls the header-filter session; ng-bootstrap owns its overlay.
 * @internal
 */
@Component({
  selector: "adapt-header-filter-trigger",
  imports: [
    AdaptComposingKeys,
    AdaptAutoFilterForm,
    AdaptIcon,
    NgbDropdown,
    NgbDropdownMenu,
    NgbDropdownToggle,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @let p = props();
    <div
      ngbDropdown
      [popperOptions]="popperOptions"
      autoClose="outside"
      data-adapttable-part="filter-header-trigger"
      style="position: relative; display: inline-block"
      [attr.data-adapttable-header-filter]="filter.overlay.sessionId"
      [open]="filter.overlay.open()"
      (openChange)="filter.overlay.setOpen($event)"
    >
      <button
        type="button"
        class="btn btn-outline-secondary btn-sm"
        ngbDropdownToggle
        style="list-style: none; cursor: pointer; display: inline-flex; align-items: center; padding: 2px"
        [attr.aria-label]="filter.caption()"
        aria-haspopup="dialog"
        [attr.aria-expanded]="filter.overlay.open()"
        [attr.data-active]="filter.active() ? '' : null"
      >
        <svg [adaptIcon]="filter.icon"></svg>
      </button>
      <div ngbDropdownMenu>
        @if (filter.overlay.open()) {
          <div
            role="dialog"
            [attr.aria-label]="filter.caption()"
            adaptComposingKeys
            data-adapttable-part="filter-header-cell"
            style="inline-size: min(20rem, calc(100vw - 2rem)); padding: 0.5rem"
          >
            <adapt-auto-filter-form
              [defs]="[p.def]"
              [source]="filter.source()"
              [labels]="p.labels"
              [registry]="filter.registry()"
            />
          </div>
        }
      </div>
    </div>
  `,
})
export class AdaptHeaderFilterTrigger {
  protected readonly popperOptions = bootstrapPopperOptions;
  /** The slot's props. */
  readonly props = input.required<FilterHeaderControlProps<unknown>>();

  /** The funnel's state, and its panel's. */
  protected readonly filter = injectHeaderFilterTrigger(this.props);
}
