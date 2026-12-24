/**
 * The controls of a compact header filter: search, select, one bound of a
 * range, and a multiple choice.
 */
import {
  closeOnEscape,
  type FilterHeaderMultiProps,
  type FilterHeaderRangeProps,
  type FilterHeaderSearchProps,
  type FilterHeaderSelectProps,
  type FilterHeaderSlots,
  floatMenu,
} from "@adapttable/angular/adapter";
import { placeOverlayBelowTrigger } from "@adapttable/angular-aria";
import {
  ChangeDetectionStrategy,
  Component,
  type ElementRef,
  input,
  type OnDestroy,
  viewChild,
} from "@angular/core";

/** Put a list at its field's start edge, at least as wide as the field. */
function placeAtFieldStart(
  list: HTMLElement,
  field: HTMLElement,
  dir: "ltr" | "rtl"
): void {
  list.style.minWidth = `${String(field.offsetWidth)}px`;
  placeOverlayBelowTrigger(list, field, dir === "rtl" ? "ltr" : "rtl");
}

/** A text search in a header cell. */
@Component({
  host: { class: "adapt-aria" },
  selector: "adapt-header-filter-search",
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <input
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
  host: { class: "adapt-aria" },
  selector: "adapt-header-filter-select",
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <select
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
  host: { class: "adapt-aria" },
  selector: "adapt-header-filter-range",
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <input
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
  host: { class: "adapt-aria" },
  selector: "adapt-header-filter-multi",
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <details
      #menu
      style="position: relative; width: 100%"
      (toggle)="toggled()"
      (keydown.escape)="dismiss($event)"
    >
      <summary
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
      </summary>
      <fieldset
        #list
        data-adapttable-part="filter-header-menu"
        [attr.aria-label]="props().label"
        [class]="props().menuClassName"
        style="position: fixed; box-sizing: border-box; overflow: auto; margin: 0; padding: 8px; display: flex; flex-direction: column; gap: 6px; background: Canvas; color: CanvasText; border: 1px solid color-mix(in srgb, currentColor 20%, transparent); border-radius: 6px"
      >
        @for (option of props().options; track option.value) {
          <label style="display: flex; gap: 8px; align-items: center">
            <input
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
    </details>
  `,
})
class AdaptHeaderFilterMulti implements OnDestroy {
  /** The menu's props. */
  readonly props = input.required<FilterHeaderMultiProps>();
  private readonly menu =
    viewChild.required<ElementRef<HTMLDetailsElement>>("menu");
  private readonly list = viewChild.required<ElementRef<HTMLElement>>("list");
  /** Ends the open list's float. */
  private settle: (() => void) | undefined;

  /**
   * Float the list while it is open: inside the header cell a short scroll box
   * would clip it and the next heading would cover it.
   */
  protected toggled(): void {
    this.settle?.();
    this.settle = undefined;
    const menu = this.menu().nativeElement;
    if (!menu.open) return;
    this.settle = floatMenu(menu, this.list().nativeElement, placeAtFieldStart);
  }

  protected dismiss(event: Event): void {
    const menu = this.menu().nativeElement;
    if (!menu.open) return;
    closeOnEscape(event, () => {
      menu.open = false;
      menu.querySelector("summary")?.focus();
    });
  }

  ngOnDestroy(): void {
    this.settle?.();
  }
}

/** This kit's controls for each filter shape. */
export const FILTER_HEADER_SLOTS: FilterHeaderSlots = {
  Search: AdaptHeaderFilterSearch,
  Select: AdaptHeaderFilterSelect,
  Range: AdaptHeaderFilterRange,
  Multi: AdaptHeaderFilterMulti,
};
