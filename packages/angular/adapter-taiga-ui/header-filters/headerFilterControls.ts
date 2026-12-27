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
import { ɵTAIGA_CONTROLS as TAIGA_CONTROLS } from "@adapttable/taiga-ui";
import {
  ChangeDetectionStrategy,
  Component,
  input,
  signal,
} from "@angular/core";

/**
 * The compact header-filter row, drawn with native controls.
 */

/** A text search in a header cell. */
@Component({
  imports: [...TAIGA_CONTROLS],
  selector: "adapt-header-filter-search",
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <tui-textfield
      ><input
        tuiInput
        type="search"
        data-adapttable-part="filter-header-input"
        [attr.aria-label]="props().label"
        [attr.placeholder]="props().placeholder"
        [value]="props().value"
        [class]="props().className"
        (input)="props().onChange($any($event.target).value)"
    /></tui-textfield>
  `,
})
class AdaptHeaderFilterSearch {
  /** The search box's props. */
  readonly props = input.required<FilterHeaderSearchProps>();
}

/** A single-choice select in a header cell. */
@Component({
  imports: [...TAIGA_CONTROLS],
  selector: "adapt-header-filter-select",
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <tui-textfield [stringify]="props().options | taigaLabels"
      ><input
        tuiSelect
        data-adapttable-part="filter-header-input"
        [attr.aria-label]="props().label"
        [ngModel]="props().value"
        [class]="props().className"
        (ngModelChange)="props().onChange($event ?? '')"
      /><tui-data-list *tuiDropdown>
        @for (option of props().options; track option.value) {
          <button tuiOption type="button" [value]="option.value">
            {{ option.label }}
          </button>
        }
      </tui-data-list></tui-textfield
    >
  `,
})
class AdaptHeaderFilterSelect {
  /** The select's props. */
  readonly props = input.required<FilterHeaderSelectProps>();
}

/** One bound of a number or date range. */
@Component({
  imports: [...TAIGA_CONTROLS],
  selector: "adapt-header-filter-range",
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <tui-textfield
      ><input
        tuiInput
        [attr.type]="props().type"
        [attr.aria-label]="props().label"
        [value]="props().value"
        (input)="props().onChange($any($event.target).value)"
    /></tui-textfield>
  `,
})
class AdaptHeaderFilterRange {
  /** The bound's props. */
  readonly props = input.required<FilterHeaderRangeProps>();
}

/** A compact multi-select menu in a header cell. */
@Component({
  imports: [...TAIGA_CONTROLS],
  selector: "adapt-header-filter-multi",
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <span style="position: relative; width: 100%"
      ><button
        tuiButton
        size="s"
        appearance="secondary"
        type="button"
        [tuiDropdown]="menuContent"
        tuiDropdownRole="dialog"
        [adaptTaigaDropdownLabel]="props().label"
        [tuiDropdownOpen]="menuOpen()"
        (tuiDropdownOpenChange)="menuOpen.set($event)"
        [attr.aria-expanded]="menuOpen()"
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
      ><ng-template #menuContent>
        <fieldset
          data-adapttable-part="filter-header-menu"
          [attr.aria-label]="props().label"
          [class]="props().menuClassName"
          style="   min-width: 100%; max-height: 220px; overflow: auto; margin: 0; padding: 8px; display: flex; flex-direction: column; gap: 6px; background: Canvas; color: CanvasText; border: 1px solid color-mix(in srgb, currentColor 20%, transparent); border-radius: 6px"
        >
          @for (option of props().options; track option.value) {
            <label style="display: flex; gap: 8px; align-items: center">
              <input
                tuiCheckbox
                type="checkbox"
                [ngModelOptions]="{ standalone: true }"
                [ngModel]="props().selected.includes(option.value)"
                (ngModelChange)="props().onToggle(option.value, $event)"
              />
              {{ option.label }}
            </label>
          }
        </fieldset>
      </ng-template></span
    >
  `,
})
class AdaptHeaderFilterMulti {
  protected readonly menuOpen = signal(false);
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
