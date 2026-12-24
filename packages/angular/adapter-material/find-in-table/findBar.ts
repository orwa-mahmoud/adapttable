/**
 * The find bar and its toolbar button, drawn with native controls.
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
import { MatButtonModule } from "@angular/material/button";
import { MatFormFieldModule } from "@angular/material/form-field";
import { MatInputModule } from "@angular/material/input";

/** The search box the find bar focuses when it opens. @internal */
@Component({
  imports: [AdaptFindField, MatFormFieldModule, MatInputModule],
  selector: "adapt-find-search",
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <mat-form-field appearance="outline" subscriptSizing="dynamic"
      ><input
        matInput
        [adaptFindField]="props()"
        type="search"
        data-adapttable-part="find-input"
        [attr.aria-label]="props().label"
        [attr.placeholder]="props().placeholder"
        [value]="props().value"
        style="font: inherit; padding: 0.25em 0.5em; min-width: 12em"
    /></mat-form-field>
  `,
})
export class AdaptFindSearch {
  /** The search field's props. */
  readonly props = input.required<FindSearchProps>();
}

/** Previous, next and close. @internal */
@Component({
  imports: [MatButtonModule],
  selector: "adapt-find-step",
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <button
      mat-button
      type="button"
      [attr.data-adapttable-part]="props().part"
      [attr.aria-label]="props().label"
      [disabled]="props().disabled === true"
      style="border: 1px solid currentColor; border-radius: 0.25em; background: transparent; color: inherit; cursor: pointer; line-height: 1; padding: 0.25em 0.5em"
      (click)="props().onClick()"
    >
      {{ props().glyph }}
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
  imports: [MatButtonModule],
  selector: "adapt-find-toolbar-button",
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: "display: contents" },
  template: `
    @if (find?.(); as state) {
      @if (state.openBar; as openBar) {
        <button
          mat-button
          type="button"
          data-adapttable-part="find-button"
          [class]="props().classNames?.findButton"
          [attr.aria-expanded]="state.open"
          [attr.aria-label]="props().labels.findInTable"
          (click)="openBar()"
        >
          {{ props().labels.findInTable }}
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
