import {
  AdaptComposingKeys,
  AdaptIcon,
  AdaptPanelFocus,
  type FilterHeaderControlProps,
  injectHeaderFilterTrigger,
} from "@adapttable/angular/adapter";
import {
  AdaptAutoFilterForm,
  ɵTAIGA_CONTROLS as TAIGA_CONTROLS,
} from "@adapttable/taiga-ui";
import { ChangeDetectionStrategy, Component, input } from "@angular/core";

/**
 * The funnel on a column's header: opens that column's filter field under
 * the header, and closes on an outside press or once a single-control write
 * finishes, when the table asks for that.
 */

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
    AdaptComposingKeys,
    AdaptPanelFocus,
    ...TAIGA_CONTROLS,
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
      ><button
        tuiButton
        size="s"
        appearance="secondary"
        type="button"
        [tuiDropdown]="menuContent"
        tuiDropdownRole="dialog"
        [adaptTaigaDropdownLabel]="filter.caption()"
        [tuiDropdownOpen]="filter.overlay.open()"
        (tuiDropdownOpenChange)="filter.overlay.setOpen($event)"
        [attr.aria-expanded]="filter.overlay.open()"
        style="list-style: none; cursor: pointer; display: inline-flex; align-items: center; padding: 2px"
        [attr.aria-label]="filter.caption()"
        [attr.data-active]="filter.active() ? '' : null"
      >
        <svg [adaptIcon]="filter.icon"></svg></button
      ><ng-template #menuContent>
        @if (filter.overlay.open()) {
          <div
            data-adapttable-part="filter-header-cell"
            adaptComposingKeys
            adaptPanelFocus
            style="   min-width: 20rem; padding: 0.5rem; background: Canvas; color: CanvasText; border: 1px solid color-mix(in srgb, currentColor 20%, transparent)"
          >
            <adapt-auto-filter-form
              [defs]="[p.def]"
              [source]="filter.source()"
              [labels]="p.labels"
              [registry]="filter.registry()"
            />
          </div>
        }</ng-template
    ></span>
  `,
})
export class AdaptHeaderFilterTrigger {
  /** The slot's props. */
  readonly props = input.required<FilterHeaderControlProps<unknown>>();

  /** The funnel's state, and its panel's. */
  protected readonly filter = injectHeaderFilterTrigger(this.props, {
    // Taiga owns outside presses for its portaled dropdown. Its checklist is
    // outside the trigger's DOM subtree but remains inside the native popup.
    pointerDismiss: false,
  });
}
