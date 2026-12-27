/**
 * The funnel on a column's header: opens that column's filter field under
 * the header, and closes on an outside press or once a single-control write
 * finishes, when the table asks for that.
 */
import {
  AdaptIcon,
  AdaptPanelFocus,
  type FilterHeaderControlProps,
  injectHeaderFilterTrigger,
} from "@adapttable/angular/adapter";
import {
  AdaptAutoFilterForm,
  AdaptMaterialPopover,
} from "@adapttable/angular-material";
import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  input,
  viewChild,
} from "@angular/core";
import { MatButtonModule } from "@angular/material/button";

/**
 * The funnel on a column's header: opens that column's filter field under
 * the header, and closes on an outside press or once a single-control write
 * finishes, when the table asks for that.
 *
 * @internal
 */
@Component({
  selector: "adapt-header-filter-trigger",
  imports: [
    AdaptPanelFocus,
    MatButtonModule,
    AdaptMaterialPopover,
    AdaptAutoFilterForm,
    AdaptIcon,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @let p = props();
    <span
      data-adapttable-part="filter-header-trigger"
      style="position: relative; display: inline-block"
      [attr.data-adapttable-header-filter]="filter.overlay.sessionId"
    >
      <button
        mat-icon-button
        type="button"
        #trigger
        [attr.aria-expanded]="filter.overlay.open()"
        (click)="filter.overlay.setOpen(!filter.overlay.open())"
        style="list-style: none; cursor: pointer; display: inline-flex; align-items: center; padding: 2px"
        [attr.aria-label]="filter.caption()"
        aria-haspopup="dialog"
        [attr.data-active]="filter.active() ? '' : null"
      >
        <svg [adaptIcon]="filter.icon"></svg>
      </button>
      @if (filter.overlay.open()) {
        <adapt-material-popover
          [origin]="triggerElement()!.nativeElement"
          align="start"
          (dismiss)="filter.overlay.setOpen(false)"
        >
          <div
            role="dialog"
            [attr.aria-label]="filter.caption()"
            data-adapttable-part="filter-header-cell"
            adaptPanelFocus
            [attr.data-adapttable-header-filter]="filter.overlay.sessionId"
            style="min-width: min(20rem, calc(100vw - 48px))"
          >
            <adapt-auto-filter-form
              [defs]="[p.def]"
              [source]="filter.source()"
              [labels]="p.labels"
              [registry]="filter.registry()"
            />
          </div>
        </adapt-material-popover>
      }
    </span>
  `,
})
export class AdaptHeaderFilterTrigger {
  /** The slot's props. */
  readonly props = input.required<FilterHeaderControlProps<unknown>>();

  protected readonly triggerElement = viewChild<
    unknown,
    ElementRef<HTMLElement>
  >("trigger", { read: ElementRef });

  /** The funnel's state, and its panel's. */
  protected readonly filter = injectHeaderFilterTrigger(this.props);
}
