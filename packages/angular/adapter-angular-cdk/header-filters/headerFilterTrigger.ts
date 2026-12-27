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
import { AdaptAutoFilterForm, AdaptCdkPopover } from "@adapttable/angular-cdk";
import { A11yModule } from "@angular/cdk/a11y";
import { Directionality } from "@angular/cdk/bidi";
import {
  ChangeDetectionStrategy,
  Component,
  inject,
  input,
} from "@angular/core";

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
    AdaptCdkPopover,
    A11yModule,
    AdaptAutoFilterForm,
    AdaptIcon,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @let p = props();
    <span
      data-adapttable-part="filter-header-trigger"
      [attr.data-adapttable-header-filter]="filter.overlay.sessionId"
    >
      <adapt-cdk-popover
        [dir]="inheritedDirection.valueSignal()"
        [trigger]="trigger"
        [content]="content"
        [open]="filter.overlay.open()"
        (openChange)="filter.overlay.setOpen($event)"
      />
      <ng-template #trigger let-toggle let-open="open">
        <button
          cdkMonitorElementFocus
          data-adapttable-cdk-control
          type="button"
          [attr.aria-expanded]="open"
          (click)="toggle()"
          style="list-style: none; cursor: pointer; display: inline-flex; align-items: center; padding: 2px"
          [attr.aria-label]="filter.caption()"
          aria-haspopup="dialog"
          [attr.data-active]="filter.active() ? '' : null"
        >
          <svg [adaptIcon]="filter.icon"></svg>
        </button>
      </ng-template>
      <ng-template #content>
        <div
          role="dialog"
          [attr.aria-label]="filter.caption()"
          data-adapttable-part="filter-header-cell"
          adaptPanelFocus
          [attr.data-adapttable-header-filter]="filter.overlay.sessionId"
          style="min-inline-size: min(20rem, calc(100vw - 48px))"
        >
          <adapt-auto-filter-form
            [defs]="[p.def]"
            [source]="filter.source()"
            [labels]="p.labels"
            [registry]="filter.registry()"
          />
        </div>
      </ng-template>
    </span>
  `,
})
export class AdaptHeaderFilterTrigger {
  protected readonly inheritedDirection = inject(Directionality);
  /** The slot's props. */
  readonly props = input.required<FilterHeaderControlProps<unknown>>();

  /** The funnel's state, and its panel's. */
  protected readonly filter = injectHeaderFilterTrigger(this.props);
}
