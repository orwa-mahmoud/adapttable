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
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  inject,
  Injector,
  input,
  viewChild,
} from "@angular/core";
import { MatFormFieldModule } from "@angular/material/form-field";
import { MatInputModule } from "@angular/material/input";
import { MatSelect, MatSelectModule } from "@angular/material/select";

/** A text search in a header cell. */
@Component({
  imports: [MatFormFieldModule, MatInputModule],
  selector: "adapt-header-filter-search",
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <mat-form-field appearance="outline" subscriptSizing="dynamic"
      ><input
        matInput
        type="search"
        data-adapttable-part="filter-header-input"
        [attr.aria-label]="props().label"
        [attr.placeholder]="props().placeholder"
        [value]="props().value"
        [class]="props().className"
        (input)="props().onChange($any($event.target).value)"
    /></mat-form-field>
  `,
})
class AdaptHeaderFilterSearch {
  /** The search box's props. */
  readonly props = input.required<FilterHeaderSearchProps>();
}

/** A single-choice select in a header cell. */
@Component({
  imports: [MatFormFieldModule, MatInputModule],
  selector: "adapt-header-filter-select",
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <mat-form-field appearance="outline" subscriptSizing="dynamic"
      ><select
        matNativeControl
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
      </select></mat-form-field
    >
  `,
})
class AdaptHeaderFilterSelect {
  /** The select's props. */
  readonly props = input.required<FilterHeaderSelectProps>();
}

/** One bound of a number or date range. */
@Component({
  imports: [MatFormFieldModule, MatInputModule],
  selector: "adapt-header-filter-range",
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <mat-form-field appearance="outline" subscriptSizing="dynamic"
      ><input
        matInput
        [type]="props().type"
        [attr.aria-label]="props().label"
        [value]="props().value"
        (input)="props().onChange($any($event.target).value)"
    /></mat-form-field>
  `,
})
class AdaptHeaderFilterRange {
  /** The bound's props. */
  readonly props = input.required<FilterHeaderRangeProps>();
}

/** A compact native Material multi-select in a header cell. */
@Component({
  selector: "adapt-header-filter-multi",
  imports: [MatSelectModule, MatFormFieldModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<mat-form-field appearance="outline" subscriptSizing="dynamic">
    <mat-select
      [panelClass]="['adapt-material-overlay', props().menuClassName ?? '']"
      (openedChange)="namePanel($event)"
      multiple
      data-adapttable-part="filter-header-input"
      [aria-label]="props().label"
      [class]="props().className"
      [value]="props().selected"
      (selectionChange)="changed($event.value)"
    >
      <mat-select-trigger>{{ props().summary }}</mat-select-trigger>
      @for (option of props().options; track option.value) {
        <mat-option [value]="option.value">{{ option.label }}</mat-option>
      }
    </mat-select></mat-form-field
  >`,
})
class AdaptHeaderFilterMulti {
  private readonly injector = inject(Injector);
  private readonly select = viewChild(MatSelect);
  protected namePanel(opened: boolean): void {
    if (!opened) return;
    // Wait for Material's panel view query to be refreshed after opening.
    afterNextRender(
      {
        write: () => {
          const select = this.select();
          if (!select?.panelOpen) return;
          const panel = select.panel?.nativeElement as HTMLElement | undefined;
          panel?.setAttribute("data-adapttable-part", "filter-header-menu");
        },
      },
      { injector: this.injector }
    );
  }
  readonly props = input.required<FilterHeaderMultiProps>();
  protected changed(values: string[]): void {
    const p = this.props();
    for (const option of p.options) {
      const selected = values.includes(option.value);
      if (p.selected.includes(option.value) !== selected)
        p.onToggle(option.value, selected);
    }
  }
}

/** This kit's controls for each filter shape. */
export const FILTER_HEADER_SLOTS: FilterHeaderSlots = {
  Search: AdaptHeaderFilterSearch,
  Select: AdaptHeaderFilterSelect,
  Range: AdaptHeaderFilterRange,
  Multi: AdaptHeaderFilterMulti,
};
