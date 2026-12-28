/**
 * The controls of a compact header filter: search, select, one bound of a
 * range, and a multiple choice.
 */
import type {
  FilterHeaderMultiProps,
  FilterHeaderRangeProps,
  FilterHeaderSearchProps,
  FilterHeaderSelectProps,
  FilterHeaderSlots,
} from "@adapttable/angular/adapter";
import {
  ɵHlmButton as HlmButton,
  ɵHlmCheckbox as HlmCheckbox,
  ɵHlmInput as HlmInput,
  ɵHlmNativeOption as HlmNativeOption,
  ɵHlmNativeSelect as HlmNativeSelect,
  ɵHlmPopoverLabel as HlmPopoverLabel,
  ɵprovideTablePanels as provideTablePanels,
} from "@adapttable/spartan";
import { ChangeDetectionStrategy, Component, input } from "@angular/core";
import { BrnCheckbox } from "@spartan-ng/brain/checkbox";
import {
  BrnPopover,
  BrnPopoverContent,
  BrnPopoverTrigger,
} from "@spartan-ng/brain/popover";

/** A text search in a header cell. */
@Component({
  imports: [HlmInput],
  selector: "adapt-header-filter-search",
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <input
      adaptHlmInput
      type="search"
      data-adapttable-part="filter-header-input"
      [attr.aria-label]="props().label"
      [attr.placeholder]="props().placeholder"
      [value]="props().value"
      [class]="props().className"
      (input)="props().onChange($any($event.target).value)"
    />
  `,
})
class AdaptHeaderFilterSearch {
  /** The search box's props. */
  readonly props = input.required<FilterHeaderSearchProps>();
}

/** A single-choice select in a header cell. */
@Component({
  imports: [HlmNativeSelect, HlmNativeOption],
  selector: "adapt-header-filter-select",
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <select
      adaptHlmNativeSelect
      data-adapttable-part="filter-header-input"
      [attr.aria-label]="props().label"
      [value]="props().value"
      [class]="props().className"
      (change)="props().onChange($any($event.target).value)"
    >
      @for (option of props().options; track option.value) {
        <option
          adaptHlmNativeOption
          [value]="option.value"
          [selected]="option.value === props().value"
        >
          {{ option.label }}
        </option>
      }
    </select>
  `,
})
class AdaptHeaderFilterSelect {
  /** The select's props. */
  readonly props = input.required<FilterHeaderSelectProps>();
}

/** One bound of a number or date range. */
@Component({
  imports: [HlmInput],
  selector: "adapt-header-filter-range",
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <input
      adaptHlmInput
      [attr.type]="props().type"
      [attr.aria-label]="props().label"
      [value]="props().value"
      (input)="props().onChange($any($event.target).value)"
    />
  `,
})
class AdaptHeaderFilterRange {
  /** The bound's props. */
  readonly props = input.required<FilterHeaderRangeProps>();
}

/** A compact multi-select menu in a header cell. */
@Component({
  providers: [provideTablePanels()],
  imports: [
    HlmButton,
    HlmCheckbox,
    BrnCheckbox,
    BrnPopover,
    HlmPopoverLabel,
    BrnPopoverContent,
    BrnPopoverTrigger,
  ],
  selector: "adapt-header-filter-multi",
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div
      brnPopover
      [adaptHlmPopoverLabel]="props().label"
      style="position: relative; width: 100%"
    >
      <button
        adaptHlmButton
        brnPopoverTrigger
        data-adapttable-part="filter-header-input"
        [attr.aria-label]="props().label"
        [class]="props().className"
        style="cursor: pointer; display: flex; align-items: center; justify-content: space-between; gap: 8px; box-sizing: border-box; width: 100%; padding: 4px 8px; border: 1px solid color-mix(in srgb, currentColor 20%, transparent); border-radius: 6px; background: Canvas; overflow: hidden; list-style: none"
      >
        <span
          style="overflow: hidden; text-overflow: ellipsis; white-space: nowrap"
          >{{ props().summary }}</span
        >
        <span aria-hidden="true">▾</span></button
      ><ng-template brnPopoverContent>
        <fieldset
          class="at-spartan-surface at-spartan-popover"
          data-adapttable-kit="spartan"
          data-adapttable-part="filter-header-menu"
          [attr.aria-label]="props().label"
          [class]="props().menuClassName"
        >
          @for (option of props().options; track option.value) {
            <label style="display: flex; gap: 8px; align-items: center">
              <brn-checkbox
                adaptHlmCheckbox
                [checked]="props().selected.includes(option.value)"
                (checkedChange)="props().onToggle(option.value, $event)"
              />
              {{ option.label }}
            </label>
          }
        </fieldset></ng-template
      >
    </div>
  `,
})
class AdaptHeaderFilterMulti {
  /** The menu's props. */
  readonly props = input.required<FilterHeaderMultiProps>();
}

/** This kit's controls for each filter shape. */
export const FILTER_HEADER_SLOTS: FilterHeaderSlots = {
  Search: AdaptHeaderFilterSearch,
  Select: AdaptHeaderFilterSelect,
  Range: AdaptHeaderFilterRange,
  Multi: AdaptHeaderFilterMulti,
};
