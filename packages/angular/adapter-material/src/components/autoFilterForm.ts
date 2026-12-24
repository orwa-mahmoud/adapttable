/**
 * The auto-built filter form: one native field per definition — a text
 * field with its operator, a yes/no select, a select, a group of checkboxes,
 * a checklist, or an operator-first number or date range.
 */
import {
  AdaptAutoFilterFormModel,
  AdaptBooleanFilterFieldModel,
  AdaptChecklistChrome,
  AdaptChecklistFilterFieldModel,
  AdaptFilterOptionsError,
  AdaptFilterWidgetFormModel,
  AdaptMultiSelectFilterFieldModel,
  AdaptRangeFilterFieldModel,
  AdaptSelectFilterFieldModel,
  AdaptTextFilterFieldModel,
  type FilterWidget,
} from "@adapttable/angular/adapter";
import { NgComponentOutlet, NgTemplateOutlet } from "@angular/common";
import { ChangeDetectionStrategy, Component } from "@angular/core";
import { MatCheckboxModule } from "@angular/material/checkbox";
import { MatFormFieldModule } from "@angular/material/form-field";
import { MatInputModule } from "@angular/material/input";

import { CHECKLIST_SLOTS } from "./checklistFilter";

/** A field's column stack: the caption is a flex item, so `gap` applies. */
const FIELD_STACK =
  "display: flex; flex-direction: column; gap: 8px; grid-column: 1 / -1; min-width: 0; margin: 0; padding: 0; border: 0";

/** A fresh id for a field's caption, which its group is labelled by. */

/** A text filter: its operator and its value. @internal */
@Component({
  imports: [MatFormFieldModule, MatInputModule],
  selector: "adapt-text-filter-field",
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: "display: contents" },
  template: `
    @let w = widget();
    <fieldset
      data-adapttable-part="filter-field"
      [attr.aria-labelledby]="id"
      [style]="stack"
    >
      <div data-adapttable-part="filter-label" [id]="id">{{ w.label }}</div>
      <div style="display: flex; flex-wrap: wrap; gap: 12px">
        <mat-form-field
          appearance="outline"
          subscriptSizing="dynamic"
          style="flex: 0 0 7rem; min-width: 0"
          ><select
            matNativeControl
            data-adapttable-part="filter-operator"
            [attr.aria-label]="labels().operator"
            [value]="w.op"
            (change)="pickOp($any($event.target).value)"
          >
            @for (op of w.ops; track op) {
              <option [value]="op" [selected]="op === w.op">
                {{ opLabel(w.opLabelKeys[op]) }}
              </option>
            }
          </select></mat-form-field
        >
        @if (w.needsValue) {
          <mat-form-field
            appearance="outline"
            subscriptSizing="dynamic"
            style="flex: 1 1 7rem; min-width: 0"
            ><input
              matInput
              type="text"
              data-adapttable-part="filter-input"
              [attr.aria-label]="w.label"
              [attr.placeholder]="def().placeholder ?? null"
              [value]="w.value"
              (input)="w.write(w.op, $any($event.target).value)"
          /></mat-form-field>
        }
      </div>
    </fieldset>
  `,
})
export class AdaptTextFilterField<
  TRow,
> extends AdaptTextFilterFieldModel<TRow> {
  protected readonly stack = FIELD_STACK;
}

/** A yes/no filter. @internal */
@Component({
  imports: [MatFormFieldModule, MatInputModule],
  selector: "adapt-boolean-filter-field",
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: "display: contents" },
  template: `
    @let w = widget();
    <label data-adapttable-part="filter-field" [style]="stack">
      <span data-adapttable-part="filter-label">{{ w.label }}</span>
      <mat-form-field appearance="outline" subscriptSizing="dynamic"
        ><select
          matNativeControl
          data-adapttable-part="filter-select"
          [attr.aria-label]="w.label"
          [value]="w.choice"
          (change)="pick($any($event.target).value)"
        >
          <option value="" [selected]="w.choice === ''">
            {{ labels().boolAny }}
          </option>
          <option value="true" [selected]="w.choice === 'true'">
            {{ labels().boolTrue }}
          </option>
          <option value="false" [selected]="w.choice === 'false'">
            {{ labels().boolFalse }}
          </option>
        </select></mat-form-field
      >
    </label>
  `,
})
export class AdaptBooleanFilterField<
  TRow,
> extends AdaptBooleanFilterFieldModel<TRow> {
  protected readonly stack = FIELD_STACK;
}

/** The choices of a select or checkbox field, following its definition. */

/** A single-choice filter. @internal */
@Component({
  imports: [AdaptFilterOptionsError, MatFormFieldModule, MatInputModule],
  selector: "adapt-select-filter-field",
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: "display: contents" },
  template: `
    @let value = current();
    <label data-adapttable-part="filter-field" [style]="stack">
      <span data-adapttable-part="filter-label">{{ caption() }}</span>
      <mat-form-field appearance="outline" subscriptSizing="dynamic"
        ><select
          matNativeControl
          data-adapttable-part="filter-select"
          [value]="value"
          (change)="source().setExtra(def().key, $any($event.target).value)"
        >
          @if (options().loading) {
            <option value="" disabled>…</option>
          } @else {
            <option value="" [selected]="value === ''">
              {{ labels().filterAll }}
            </option>
            @for (option of options().options; track option.value) {
              <option
                [value]="option.value"
                [selected]="option.value === value"
              >
                {{ option.label }}
              </option>
            }
          }
        </select></mat-form-field
      >
      <adapt-filter-options-error
        [error]="options().error"
        [labels]="labels()"
      />
    </label>
  `,
})
export class AdaptSelectFilterField<
  TRow,
> extends AdaptSelectFilterFieldModel<TRow> {
  protected readonly stack = FIELD_STACK;
}

/** A multi-choice filter drawn as checkboxes. @internal */
@Component({
  imports: [AdaptFilterOptionsError, MatCheckboxModule],
  selector: "adapt-multi-select-filter-field",
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: "display: contents" },
  template: `
    <fieldset
      data-adapttable-part="filter-field"
      [attr.aria-labelledby]="id"
      [style]="stack"
    >
      <div data-adapttable-part="filter-label" [id]="id">{{ caption() }}</div>
      <div
        class="adapt-material-filter-checkbox-group"
        style="display: flex; flex-direction: column; gap: 10px; overflow: auto"
        [style.max-height.px]="listHeight"
      >
        @if (options().loading) {
          <span class="adapt-material-filter-options-loading">…</span>
        } @else {
          @for (option of options().options; track option.value) {
            <div data-adapttable-part="filter-checkbox">
              <mat-checkbox
                [checked]="selected().includes(option.value)"
                (change)="toggle(option.value, $event.checked)"
              >
                {{ option.label }}
              </mat-checkbox>
            </div>
          }
        }
        <adapt-filter-options-error
          [error]="options().error"
          [labels]="labels()"
        />
      </div>
    </fieldset>
  `,
})
export class AdaptMultiSelectFilterField<
  TRow,
> extends AdaptMultiSelectFilterFieldModel<TRow> {
  protected readonly stack = FIELD_STACK.replace(
    "grid-column: 1 / -1",
    "grid-column: auto"
  );
}

/** An operator-first number or date range. @internal */
@Component({
  imports: [MatFormFieldModule, MatInputModule],
  selector: "adapt-range-filter-field",
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: "display: contents" },
  template: `
    @let w = widget();
    @let l = labels();
    <fieldset
      data-adapttable-part="filter-field"
      [attr.aria-labelledby]="id"
      [style]="stack"
    >
      <div data-adapttable-part="filter-label" [id]="id">{{ w.label }}</div>
      <div style="display: flex; flex-wrap: wrap; gap: 12px">
        <mat-form-field appearance="outline" subscriptSizing="dynamic"
          ><select
            matNativeControl
            data-adapttable-part="filter-operator"
            style="flex: 0 0 8.5rem; width: 8.5rem"
            [attr.aria-label]="l.operator"
            [value]="w.op ?? ''"
            (change)="pickOp($any($event.target).value)"
          >
            <option value="" [selected]="w.op === undefined">
              {{ l.operator }}
            </option>
            @for (op of w.ops; track op) {
              <option [value]="op" [selected]="op === w.op">
                {{ opLabel(op) }}
              </option>
            }
          </select></mat-form-field
        >
        @if (w.arity === "two") {
          <mat-form-field appearance="outline" subscriptSizing="dynamic"
            ><input
              matInput
              data-adapttable-part="filter-input"
              style="flex: 1 1 7rem; min-width: 7rem"
              [type]="w.inputType"
              [attr.placeholder]="l.from"
              [attr.aria-label]="l.from"
              [value]="w.a"
              (input)="w.write(w.op, $any($event.target).value, w.b)"
          /></mat-form-field>
          <mat-form-field appearance="outline" subscriptSizing="dynamic"
            ><input
              matInput
              data-adapttable-part="filter-input"
              style="flex: 1 1 7rem; min-width: 7rem"
              [type]="w.inputType"
              [attr.placeholder]="l.to"
              [attr.aria-label]="l.to"
              [value]="w.b"
              (input)="w.write(w.op, w.a, $any($event.target).value)"
          /></mat-form-field>
        }
        @if (w.op === "relative") {
          @let token = relative();
          <mat-form-field appearance="outline" subscriptSizing="dynamic"
            ><select
              matNativeControl
              data-adapttable-part="filter-input"
              style="flex: 1 1 8.5rem; min-width: 8.5rem"
              [attr.aria-label]="l.opRelative"
              [value]="token.preset"
              (change)="pickPreset($any($event.target).value)"
            >
              @for (preset of presets; track preset) {
                <option [value]="preset" [selected]="preset === token.preset">
                  {{ presetLabel(preset) }}
                </option>
              }
            </select></mat-form-field
          >
          @if (token.preset === "last" || token.preset === "next") {
            <mat-form-field appearance="outline" subscriptSizing="dynamic"
              ><input
                matInput
                type="number"
                min="1"
                data-adapttable-part="filter-input"
                style="flex: 0 0 4.5rem; width: 4.5rem"
                [attr.aria-label]="l.value"
                [value]="token.n"
                (input)="pickCount($any($event.target).value)"
            /></mat-form-field>
          }
        }
        @if (
          w.op !== undefined &&
          w.op !== "relative" &&
          w.arity !== "none" &&
          w.arity !== "two"
        ) {
          <mat-form-field appearance="outline" subscriptSizing="dynamic"
            ><input
              matInput
              data-adapttable-part="filter-input"
              style="flex: 1 1 7rem; min-width: 7rem"
              [type]="w.inputType"
              [attr.placeholder]="l.value"
              [attr.aria-label]="l.value"
              [value]="w.a"
              (input)="w.write(w.op, $any($event.target).value, '')"
          /></mat-form-field>
        }
      </div>
    </fieldset>
  `,
})
export class AdaptRangeFilterField<
  TRow,
> extends AdaptRangeFilterFieldModel<TRow> {
  protected readonly stack = FIELD_STACK;
}

/**
 * The auto-built filter form: one native field per definition.
 *
 * @public
 */
@Component({
  selector: "adapt-auto-filter-form",
  imports: [
    AdaptBooleanFilterField,
    AdaptChecklistChrome,
    AdaptMultiSelectFilterField,
    AdaptRangeFilterField,
    AdaptSelectFilterField,
    AdaptTextFilterField,
    NgComponentOutlet,
    NgTemplateOutlet,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: "display: contents" },
  template: `
    @for (field of fields(); track field.def.key) {
      @let def = field.def;
      @if (field.renderer?.template; as template) {
        <ng-container
          [ngTemplateOutlet]="template"
          [ngTemplateOutletContext]="field.context"
        />
      } @else if (field.renderer?.component; as component) {
        <ng-container
          [ngComponentOutlet]="component"
          [ngComponentOutletInputs]="field.renderer.inputs"
        />
      } @else if (field.text; as text) {
        {{ text }}
      } @else {
        @switch (kindOf(def)) {
          @case ("text") {
            <adapt-text-filter-field
              [def]="def"
              [source]="source()"
              [labels]="labels()"
            />
          }
          @case ("boolean") {
            <adapt-boolean-filter-field
              [def]="def"
              [source]="source()"
              [labels]="labels()"
            />
          }
          @case ("select") {
            <adapt-select-filter-field
              [def]="def"
              [source]="source()"
              [labels]="labels()"
            />
          }
          @case ("multiSelect") {
            <adapt-multi-select-filter-field
              [def]="def"
              [source]="source()"
              [labels]="labels()"
            />
          }
          @case ("checklist") {
            <adapt-checklist-chrome
              [def]="def"
              [source]="source()"
              [labels]="labels()"
              [slots]="checklistSlots"
            />
          }
          @case ("range") {
            <adapt-range-filter-field
              [def]="def"
              [source]="source()"
              [labels]="labels()"
            />
          }
        }
      }
    }
  `,
})
export class AdaptAutoFilterForm<TRow> extends AdaptAutoFilterFormModel<TRow> {
  protected readonly checklistSlots = CHECKLIST_SLOTS;
}

/** The Angular Material searchable checklist field. @internal */
@Component({
  selector: "adapt-checklist-filter-field",
  imports: [AdaptChecklistChrome],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: "display: contents" },
  template: `
    <adapt-checklist-chrome
      [def]="def()"
      [source]="source()"
      [labels]="labels()"
      [slots]="slots"
    />
  `,
})
export class AdaptChecklistFilterField<
  TRow,
> extends AdaptChecklistFilterFieldModel<TRow> {
  protected readonly slots = CHECKLIST_SLOTS;
}

/** The Angular Material text filter: its operator and its value. @public */
export const textFilterWidget: FilterWidget = {
  kinds: ["text"],
  render: AdaptTextFilterField,
};
/** The Angular Material yes/no filter. @public */
export const booleanFilterWidget: FilterWidget = {
  kinds: ["boolean"],
  render: AdaptBooleanFilterField,
};
/** The Angular Material single-choice filter. @public */
export const selectFilterWidget: FilterWidget = {
  kinds: ["select"],
  render: AdaptSelectFilterField,
};
/** The Angular Material multiple-choice filter. @public */
export const multiSelectFilterWidget: FilterWidget = {
  kinds: ["multiSelect"],
  render: AdaptMultiSelectFilterField,
};
/** The Angular Material searchable checklist filter. @public */
export const checklistFilterWidget: FilterWidget = {
  kinds: ["checklist"],
  render: AdaptChecklistFilterField,
};
/** The Angular Material operator-first number and date range filter. @public */
export const rangeFilterWidget: FilterWidget = {
  kinds: ["dateRange", "numberRange"],
  render: AdaptRangeFilterField,
};

/**
 * The filter form its filters feature composes: one field per definition,
 * drawn with the widget composed for its kind.
 *
 * @internal
 */
@Component({
  selector: "adapt-widget-filter-form",
  imports: [NgComponentOutlet, NgTemplateOutlet],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: "display: contents" },
  template: `
    @for (field of widgetFields(); track field.def.key) {
      @if (field.renderer?.template; as template) {
        <ng-container
          [ngTemplateOutlet]="template"
          [ngTemplateOutletContext]="field.context"
        />
      } @else if (field.renderer?.component; as component) {
        <ng-container
          [ngComponentOutlet]="component"
          [ngComponentOutletInputs]="field.renderer.inputs"
        />
      } @else if (field.text; as text) {
        {{ text }}
      } @else if (field.widget; as widget) {
        <ng-container
          [ngComponentOutlet]="widget"
          [ngComponentOutletInputs]="field.inputs"
        />
      }
    }
  `,
})
export class AdaptWidgetFilterForm<
  TRow,
> extends AdaptFilterWidgetFormModel<TRow> {}
