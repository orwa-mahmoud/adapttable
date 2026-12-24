/**
 * The funnel on a column's header: opens that column's filter field under
 * the header, and closes on an outside press or once a single-control write
 * finishes, when the table asks for that.
 */
import {
  AdaptComposingKeys,
  AdaptIcon,
  AdaptPanelFocus,
  type FilterHeaderControlProps,
  injectHeaderFilterTrigger,
} from "@adapttable/angular/adapter";
import {
  AdaptAutoFilterForm,
  ɵAdaptDialogToggle as AdaptDialogToggle,
  ɵinjectBootstrapOverlayContainer as injectBootstrapOverlayContainer,
} from "@adapttable/ngx-bootstrap";
import { ChangeDetectionStrategy, Component, input } from "@angular/core";
import {
  BsDropdownDirective,
  BsDropdownMenuDirective,
} from "ngx-bootstrap/dropdown";

/**
 * The binding controls the header-filter session; ngx-bootstrap owns its overlay.
 * @internal
 */
@Component({
  selector: "adapt-header-filter-trigger",
  imports: [
    AdaptComposingKeys,
    AdaptDialogToggle,
    AdaptPanelFocus,
    AdaptAutoFilterForm,
    AdaptIcon,
    BsDropdownDirective,
    BsDropdownMenuDirective,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @let p = props();
    <div
      #menu="bs-dropdown"
      dropdown
      [isAnimated]="false"
      [container]="overlayContainer()"
      [autoClose]="true"
      [insideClick]="true"
      data-adapttable-part="filter-header-trigger"
      style="position: relative; display: inline-block"
      [attr.data-adapttable-header-filter]="filter.overlay.sessionId"
      [isOpen]="filter.overlay.open()"
      (isOpenChange)="filter.overlay.setOpen($event)"
    >
      <button
        #trigger
        type="button"
        class="btn btn-outline-secondary btn-sm"
        adaptDialogToggle
        style="list-style: none; cursor: pointer; display: inline-flex; align-items: center; padding: 2px"
        [attr.aria-label]="filter.caption()"
        [attr.aria-expanded]="filter.overlay.open()"
        [attr.data-active]="filter.active() ? '' : null"
      >
        <svg [adaptIcon]="filter.icon"></svg>
      </button>
      <div
        class="dropdown-menu"
        *dropdownMenu
        (keydown.escape)="
          $event.preventDefault();
          $event.stopPropagation();
          menu.hide();
          trigger.focus()
        "
      >
        @if (filter.overlay.open()) {
          <div
            role="dialog"
            [attr.aria-label]="filter.caption()"
            adaptComposingKeys
            data-adapttable-part="filter-header-cell"
            adaptPanelFocus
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
  protected readonly overlayContainer = injectBootstrapOverlayContainer();
  /** The slot's props. */
  readonly props = input.required<FilterHeaderControlProps<unknown>>();

  /** The funnel's state, and its panel's. */
  protected readonly filter = injectHeaderFilterTrigger(this.props, {
    // ngx-bootstrap recognises its portaled menu and owns outside dismissal.
    pointerDismiss: false,
  });
}
