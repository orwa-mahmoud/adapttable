import type {
  FilterDef,
  FilterFormSource,
  FilterTypeRegistry,
  TableLabels,
} from "@adapttable/angular";
import {
  AdaptFilterHeaderChrome,
  AdaptFilterHeaderControlChrome,
  type FilterHeaderClassNames,
  type FilterHeaderMultiProps,
  type FilterHeaderRangeProps,
  type FilterHeaderSearchProps,
  type FilterHeaderSelectProps,
  type FilterHeaderSlots,
  injectTableHostDisplay,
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

const SLOTS: FilterHeaderSlots = {
  Search: AdaptHeaderFilterSearch,
  Select: AdaptHeaderFilterSelect,
  Range: AdaptHeaderFilterRange,
  Multi: AdaptHeaderFilterMulti,
};

/**
 * One compact header filter, drawn with this kit's native controls.
 *
 * @public
 */
@Component({
  selector: "adapt-filter-header-control",
  imports: [...TAIGA_CONTROLS, AdaptFilterHeaderControlChrome],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: "display: contents" },
  template: `
    <adapt-filter-header-control-chrome
      [def]="def()"
      [source]="source()"
      [labels]="labels()"
      [className]="className()"
      [registry]="registry()"
      [slots]="slots"
    />
  `,
})
export class AdaptFilterHeaderControl<TRow> {
  /** The filter this control edits. */
  readonly def = input.required<FilterDef<TRow>>();
  /** Reads and writes the active filter values. */
  readonly source = input.required<FilterFormSource<TRow>>();
  /** Resolved labels, every key filled. */
  readonly labels = input.required<Required<TableLabels>>();
  /** Class for the control. */
  readonly className = input<string>();
  /** Custom filter types, beyond the built-ins. */
  readonly registry = input<FilterTypeRegistry>();

  /** This kit's native controls. */
  protected readonly slots = SLOTS;
}

/**
 * The filter row under the column headers, drawn with this kit's controls.
 *
 * In a table the server renders, put it on the head and keep your own header
 * row inside: `<thead adaptFilterHeaderRow …><tr>…</tr></thead>`.
 *
 * @public
 */
@Component({
  selector: "adapt-filter-header-row, thead[adaptFilterHeaderRow]",
  imports: [...TAIGA_CONTROLS, AdaptFilterHeaderChrome],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { "[style.display]": "display" },
  template: `
    <ng-content />
    <tr
      adaptFilterHeaderChrome
      [enabled]="enabled()"
      [columns]="columns()"
      [defs]="defs()"
      [source]="source()"
      [labels]="labels()"
      [registry]="registry()"
      [expandable]="expandable()"
      [showReorder]="showReorder()"
      [selection]="selection()"
      [showActions]="showActions()"
      [columnSpacers]="columnSpacers()"
      [cellStyle]="cellStyle()"
      [pinSide]="pinSide()"
      [padStyle]="padStyle()"
      [stickyAttr]="stickyAttr()"
      [classNames]="classNames()"
      [slots]="slots"
    ></tr>
  `,
})
export class AdaptFilterHeaderRow<TRow> {
  /** When false the row does not render, even if definitions exist. */
  readonly enabled = input(true);
  /** Visible columns, so each filter lands under its own header. */
  readonly columns = input.required<readonly { readonly key: string }[]>();
  /** Filter definitions to render. */
  readonly defs = input.required<readonly FilterDef<TRow>[]>();
  /** Reads and writes the active filter values. */
  readonly source = input.required<FilterFormSource<TRow>>();
  /** Resolved labels, every key filled. */
  readonly labels = input.required<Required<TableLabels>>();
  /** Custom filter types, beyond the built-ins. */
  readonly registry = input<FilterTypeRegistry>();
  /** Whether an expansion column is injected. */
  readonly expandable = input(false);
  /** Whether a reorder column is injected. */
  readonly showReorder = input(false);
  /** Whether a selection column is injected. */
  readonly selection = input(false);
  /** Whether an actions column is injected. */
  readonly showActions = input(false);
  /** Widths standing in for columns outside the window. */
  readonly columnSpacers = input<{
    readonly start: number;
    readonly end: number;
  }>();
  /** Width and sticky offsets for a column's filter cell. */
  readonly cellStyle =
    input<
      (column: {
        readonly key: string;
      }) => Readonly<Record<string, string>> | undefined
    >();
  /** Edge a column is pinned to, absent when it floats. */
  readonly pinSide = input<(key: string) => "start" | "end" | undefined>();
  /** Style for the spacer cells at either end. */
  readonly padStyle = input<Readonly<Record<string, string>>>();
  /** Present only when the row sticks, for styling hooks. */
  readonly stickyAttr = input<true>();
  /** Per-part classes for the row. */
  readonly classNames = input<FilterHeaderClassNames>();

  /** The host's `display`: null when the host is a table head. */
  protected readonly display = injectTableHostDisplay();

  /** This kit's native controls. */
  protected readonly slots = SLOTS;
}
