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
import { AdaptCdkPopover } from "@adapttable/angular-cdk";
import { A11yModule } from "@angular/cdk/a11y";
import { Directionality } from "@angular/cdk/bidi";
import {
  ChangeDetectionStrategy,
  Component,
  inject,
  input,
} from "@angular/core";

/** A text search in a header cell. */
@Component({
  imports: [A11yModule],
  selector: "adapt-header-filter-search",
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <input
      cdkMonitorElementFocus
      data-adapttable-cdk-control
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
  imports: [A11yModule],
  selector: "adapt-header-filter-select",
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <select
      cdkMonitorElementFocus
      data-adapttable-cdk-control
      data-adapttable-part="filter-header-input"
      [attr.aria-label]="props().label"
      [value]="props().value"
      [class]="props().className"
      (change)="props().onChange($any($event.target).value)"
    >
      @for (option of props().options; track option.value) {
        <option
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
  imports: [A11yModule],
  selector: "adapt-header-filter-range",
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <input
      cdkMonitorElementFocus
      data-adapttable-cdk-control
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
  imports: [AdaptCdkPopover, A11yModule],
  selector: "adapt-header-filter-multi",
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <adapt-cdk-popover
      [dir]="inheritedDirection.valueSignal()"
      [trigger]="trigger"
      [content]="content"
    />
    <ng-template #trigger let-toggle let-open="open">
      <button
        cdkMonitorElementFocus
        data-adapttable-cdk-control
        type="button"
        [attr.aria-expanded]="open"
        (click)="toggle()"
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
    </ng-template>
    <ng-template #content>
      <fieldset
        data-adapttable-part="filter-header-menu"
        [attr.aria-label]="props().label"
        [class]="props().menuClassName"
        style="min-width: 100%; max-height: 220px; overflow: auto; margin: 0; padding: 8px; display: flex; flex-direction: column; gap: 6px; background: Canvas; color: CanvasText; border: 1px solid color-mix(in srgb, currentColor 20%, transparent); border-radius: 6px"
      >
        @for (option of props().options; track option.value) {
          <label style="display: flex; gap: 8px; align-items: center">
            <input
              cdkMonitorElementFocus
              data-adapttable-cdk-control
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
    </ng-template>
  `,
})
class AdaptHeaderFilterMulti {
  protected readonly inheritedDirection = inject(Directionality);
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
