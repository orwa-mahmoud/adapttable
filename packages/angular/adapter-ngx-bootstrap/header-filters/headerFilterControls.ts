/**
 * The controls of a compact header filter: search, select, one bound of a
 * range, and a multiple choice.
 */
import {
  AdaptBootstrapHeaderFilterRange,
  AdaptBootstrapHeaderFilterSearch,
  AdaptBootstrapHeaderFilterSelect,
  type FilterHeaderMultiProps,
  type FilterHeaderSlots,
} from "@adapttable/angular/adapter";
import { ɵinjectBootstrapOverlayContainer as injectBootstrapOverlayContainer } from "@adapttable/ngx-bootstrap";
import { ChangeDetectionStrategy, Component, input } from "@angular/core";
import {
  BsDropdownDirective,
  BsDropdownMenuDirective,
  BsDropdownToggleDirective,
} from "ngx-bootstrap/dropdown";

/** A compact multi-select menu in a header cell. */
@Component({
  selector: "adapt-header-filter-multi",
  imports: [
    BsDropdownDirective,
    BsDropdownMenuDirective,
    BsDropdownToggleDirective,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div
      #menu="bs-dropdown"
      dropdown
      [isAnimated]="false"
      [container]="overlayContainer()"
      [autoClose]="true"
      [insideClick]="true"
      style="position: relative; width: 100%"
    >
      <button
        #trigger
        class="btn btn-outline-secondary btn-sm"
        type="button"
        dropdownToggle
        data-adapttable-part="filter-header-input"
        [attr.aria-label]="props().label"
        [class]="props().className"
        style="cursor: pointer; display: flex; align-items: center; justify-content: space-between; gap: 8px; box-sizing: border-box; width: 100%; padding: 4px 8px; border: 1px solid color-mix(in srgb, currentColor 20%, transparent); border-radius: 6px; background: Canvas; overflow: hidden; list-style: none"
      >
        <span
          style="overflow: hidden; text-overflow: ellipsis; white-space: nowrap"
          >{{ props().summary }}</span
        >
        <span aria-hidden="true">▾</span>
      </button>
      <fieldset
        *dropdownMenu
        (keydown.escape)="
          $event.preventDefault();
          $event.stopPropagation();
          menu.hide();
          trigger.focus()
        "
        data-adapttable-part="filter-header-menu"
        [attr.aria-label]="props().label"
        [class]="props().menuClassName"
        style="max-height: 220px; overflow: auto; margin: 0; padding: 8px"
      >
        @for (option of props().options; track option.value) {
          <label style="display: flex; gap: 8px; align-items: center">
            <input
              class="form-check-input"
              type="checkbox"
              [checked]="props().selected.includes(option.value)"
              (change)="
                props().onToggle(option.value, $any($event.target).checked)
              "
            />
            {{ option.label }}
          </label>
        }
      </fieldset>
    </div>
  `,
})
class AdaptHeaderFilterMulti {
  protected readonly overlayContainer = injectBootstrapOverlayContainer();
  /** The menu's props. */
  readonly props = input.required<FilterHeaderMultiProps>();
}

/** This kit's controls for each filter shape. */
export const FILTER_HEADER_SLOTS: FilterHeaderSlots = {
  Search: AdaptBootstrapHeaderFilterSearch,
  Select: AdaptBootstrapHeaderFilterSelect,
  Range: AdaptBootstrapHeaderFilterRange,
  Multi: AdaptHeaderFilterMulti,
};
