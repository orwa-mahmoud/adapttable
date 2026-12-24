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
import { AdaptOverlayOrigin, OVERLAY_Z } from "@adapttable/ng-zorro";
import {
  ChangeDetectionStrategy,
  Component,
  effect,
  ElementRef,
  input,
  signal,
  viewChild,
} from "@angular/core";
import { FormsModule } from "@angular/forms";
import { NzButtonModule } from "ng-zorro-antd/button";
import { NzCheckboxModule } from "ng-zorro-antd/checkbox";
import { NzDropdownModule } from "ng-zorro-antd/dropdown";
import { NzInputModule } from "ng-zorro-antd/input";
import { NzSelectModule } from "ng-zorro-antd/select";

let nextHeaderId = 0;

function headerId(): string {
  nextHeaderId += 1;
  return `adapttable-header-select-${String(nextHeaderId)}`;
}

/** A text search in a header cell. */
@Component({
  selector: "adapt-header-filter-search",
  imports: [NzInputModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <input
      nz-input
      nzSize="small"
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
  selector: "adapt-header-filter-select",
  imports: [AdaptOverlayOrigin, FormsModule, NzSelectModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <label
      [for]="id"
      style="position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap"
      >{{ props().label }}</label
    >
    <nz-select
      adaptOverlayOrigin
      nzSize="small"
      [nzId]="id"
      data-adapttable-part="filter-header-input"
      [ngModel]="props().value"
      [class]="props().className"
      style="width: 100%"
      (ngModelChange)="props().onChange($event)"
    >
      @for (option of props().options; track option.value) {
        <nz-option [nzValue]="option.value" [nzLabel]="option.label" />
      }
    </nz-select>
  `,
})
class AdaptHeaderFilterSelect {
  /** The select's props. */
  readonly props = input.required<FilterHeaderSelectProps>();
  protected readonly id = headerId();
}

/** One bound of a number or date range. */
@Component({
  selector: "adapt-header-filter-range",
  imports: [NzInputModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <input
      nz-input
      nzSize="small"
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
  selector: "adapt-header-filter-multi",
  imports: [FormsModule, NzButtonModule, NzCheckboxModule, NzDropdownModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <button
      #trigger
      nz-button
      nz-dropdown
      nzSize="small"
      type="button"
      nzTrigger="click"
      [nzDropdownMenu]="menu"
      [nzClickHide]="false"
      [nzBackdrop]="false"
      [nzVisible]="open()"
      [nzOverlayStyle]="overlayStyle"
      (nzVisibleChange)="open.set($event)"
      data-adapttable-part="filter-header-input"
      [attr.aria-label]="props().label"
      [attr.aria-expanded]="open()"
      aria-haspopup="dialog"
      [class]="props().className"
      style="width: 100%; overflow: hidden"
      (keydown.escape)="dismiss($event)"
    >
      <span>{{ props().summary }} </span><span aria-hidden="true">▾</span>
    </button>
    <nz-dropdown-menu #menu="nzDropdownMenu">
      <fieldset
        #choices
        role="dialog"
        class="ant-dropdown-menu"
        data-adapttable-part="filter-header-menu"
        [attr.aria-label]="props().label"
        [class]="props().menuClassName"
        style="min-width: 10rem; max-height: 220px; overflow: auto; margin: 0; padding: 8px; display: flex; flex-direction: column; gap: 6px; border: 0"
        (keydown.escape)="dismiss($event)"
      >
        @for (option of props().options; track option.value) {
          <label
            nz-checkbox
            [ngModel]="props().selected.includes(option.value)"
            (ngModelChange)="props().onToggle(option.value, $event)"
            >{{ option.label }}</label
          >
        }
      </fieldset>
    </nz-dropdown-menu>
  `,
})
class AdaptHeaderFilterMulti {
  /** The menu's props. */
  readonly props = input.required<FilterHeaderMultiProps>();
  protected readonly open = signal(false);
  protected readonly overlayStyle = { zIndex: OVERLAY_Z };
  private readonly trigger = viewChild.required<
    ElementRef<HTMLButtonElement>,
    ElementRef<HTMLButtonElement>
  >("trigger", { read: ElementRef });
  private readonly choices = viewChild<ElementRef<HTMLElement>>("choices");

  constructor() {
    effect(() => {
      if (this.open())
        this.choices()
          ?.nativeElement.querySelector<HTMLInputElement>("input")
          ?.focus();
    });
  }

  protected dismiss(event: Event): void {
    event.preventDefault();
    event.stopPropagation();
    this.open.set(false);
    this.trigger().nativeElement.focus();
  }
}

/** This kit's controls for each filter shape. */
export const FILTER_HEADER_SLOTS: FilterHeaderSlots = {
  Search: AdaptHeaderFilterSearch,
  Select: AdaptHeaderFilterSelect,
  Range: AdaptHeaderFilterRange,
  Multi: AdaptHeaderFilterMulti,
};
