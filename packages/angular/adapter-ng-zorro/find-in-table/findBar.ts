/**
 * The find bar and its toolbar button, drawn with NG-ZORRO controls.
 */
import { ADAPTTABLE_FIND_STATE } from "@adapttable/angular";
import {
  AdaptFindBarChrome,
  AdaptFindField,
  type FindBarProps,
  type FindBarSlots,
  type FindButtonSlotProps,
  type FindSearchProps,
  type ToolbarEntrySlotProps,
} from "@adapttable/angular/adapter";
import {
  ChangeDetectionStrategy,
  Component,
  inject,
  input,
} from "@angular/core";
import { NzButtonModule } from "ng-zorro-antd/button";
import { NzInputModule } from "ng-zorro-antd/input";

/** The search box the find bar focuses when it opens. @internal */
@Component({
  selector: "adapt-find-search",
  imports: [AdaptFindField, NzInputModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <input
      nz-input
      nzSize="small"
      [adaptFindField]="props()"
      type="search"
      data-adapttable-part="find-input"
      [attr.aria-label]="props().label"
      [attr.placeholder]="props().placeholder"
      [value]="props().value"
      style="min-width: 12em"
    />
  `,
})
export class AdaptFindSearch {
  /** The search field's props. */
  readonly props = input.required<FindSearchProps>();
}

/** Previous, next and close. @internal */
@Component({
  selector: "adapt-find-step",
  imports: [NzButtonModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <button
      nz-button
      nzSize="small"
      type="button"
      [attr.data-adapttable-part]="props().part"
      [attr.aria-label]="props().label"
      [disabled]="props().disabled === true"
      (click)="props().onClick()"
    >
      <span>{{ props().glyph }} </span>
    </button>
  `,
})
export class AdaptFindStep {
  /** Which find-bar button this is. */
  readonly props = input.required<FindButtonSlotProps>();
}

const SLOTS: FindBarSlots = { Search: AdaptFindSearch, Button: AdaptFindStep };

/**
 * The find bar, drawn with this kit's input and buttons.
 *
 * @public
 */
@Component({
  selector: "adapt-find-bar",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [AdaptFindBarChrome],
  host: { style: "display: contents" },
  template: `
    <adapt-find-bar-chrome
      [find]="props().find"
      [labels]="props().labels"
      [className]="props().className"
      [slots]="slots"
    />
  `,
})
export class AdaptFindBar {
  /** The slot's props. */
  readonly props = input.required<FindBarProps>();
  /** This kit's search field and buttons. */
  protected readonly slots = SLOTS;
}

/**
 * A toolbar button that opens the find bar. Draws nothing outside a table
 * that composed find.
 *
 * @public
 */
@Component({
  selector: "adapt-find-toolbar-button",
  imports: [NzButtonModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: "display: contents" },
  template: `
    @if (find?.(); as state) {
      @if (state.openBar; as openBar) {
        <button
          nz-button
          nzSize="small"
          type="button"
          data-adapttable-part="find-button"
          [class]="props().classNames?.findButton"
          [attr.aria-expanded]="state.open"
          [attr.aria-label]="props().labels.findInTable"
          (click)="openBar()"
        >
          <span>{{ props().labels.findInTable }} </span>
        </button>
      }
    }
  `,
})
export class AdaptFindToolbarButton {
  /** The toolbar extras' props. */
  readonly props = input.required<ToolbarEntrySlotProps>();
  /** The table's find state, when find is composed. */
  protected readonly find = inject(ADAPTTABLE_FIND_STATE, { optional: true });
}
