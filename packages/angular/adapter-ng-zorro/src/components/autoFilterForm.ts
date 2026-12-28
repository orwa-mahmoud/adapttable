/**
 * The auto-built filter form: one NG-ZORRO field per definition — a text
 * field with its operator, a yes/no select, a select, a group of checkboxes,
 * a checklist, or an operator-first number or date range.
 */
import { injectElementId } from "@adapttable/angular";
import {
  AdaptAttrs,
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
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  input,
  output,
  viewChild,
} from "@angular/core";
import { FormsModule } from "@angular/forms";
import { NzCheckboxModule } from "ng-zorro-antd/checkbox";
import { NzInputModule } from "ng-zorro-antd/input";
import { NzInputNumberModule } from "ng-zorro-antd/input-number";
import { NzSelectModule } from "ng-zorro-antd/select";

import { CHECKLIST_SLOTS } from "./checklistFilter";
import { AdaptOverlayOrigin } from "./overlayPlacement";

/** A field's column stack: the caption is a flex item, so `gap` applies. */
const FIELD_STACK =
  "display: flex; flex-direction: column; gap: 8px; grid-column: 1 / -1; min-width: 0; margin: 0; padding: 0; border: 0";

const HIDDEN_LABEL =
  "position: absolute; width: 1px; height: 1px; padding: 0; overflow: hidden; clip-path: inset(50%); white-space: nowrap";

/** A fresh id for a field's caption, which its group is labelled by. */

/** A text filter: its operator and its value. @internal */
@Component({
  selector: "adapt-text-filter-field",
  imports: [AdaptOverlayOrigin, FormsModule, NzInputModule, NzSelectModule],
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
        <label [for]="id + '-operator'" [style]="hiddenLabel">{{
          labels().operator
        }}</label>
        <nz-select
          adaptOverlayOrigin
          nzSize="default"
          [nzId]="id + '-operator'"
          data-adapttable-part="filter-operator"
          style="flex: 0 0 7rem; width: 7rem"
          [ngModel]="w.op"
          (ngModelChange)="pickOp($event)"
        >
          @for (op of w.ops; track op) {
            <nz-option [nzValue]="op" [nzLabel]="opLabel(w.opLabelKeys[op])" />
          }
        </nz-select>
        @if (w.needsValue) {
          <input
            nz-input
            nzSize="default"
            type="text"
            data-adapttable-part="filter-input"
            style="flex: 1 1 7rem; min-width: 0; width: 0"
            [attr.aria-label]="w.label"
            [attr.placeholder]="def().placeholder ?? null"
            [value]="w.value"
            (input)="w.write(w.op, $any($event.target).value)"
          />
        }
      </div>
    </fieldset>
  `,
})
export class AdaptTextFilterField<
  TRow,
> extends AdaptTextFilterFieldModel<TRow> {
  protected readonly hiddenLabel = HIDDEN_LABEL;

  protected readonly stack = FIELD_STACK;
}

/** A yes/no filter. @internal */
@Component({
  selector: "adapt-boolean-filter-field",
  imports: [AdaptOverlayOrigin, FormsModule, NzSelectModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: "display: contents" },
  template: `
    @let w = widget();
    <div data-adapttable-part="filter-field" [style]="stack">
      <label data-adapttable-part="filter-label" [for]="id">{{
        w.label
      }}</label>
      <nz-select
        adaptOverlayOrigin
        nzSize="default"
        data-adapttable-part="filter-select"
        [nzId]="id"
        [ngModel]="w.choice"
        (ngModelChange)="pick($event)"
      >
        <nz-option nzValue="" [nzLabel]="labels().boolAny" />
        <nz-option nzValue="true" [nzLabel]="labels().boolTrue" />
        <nz-option nzValue="false" [nzLabel]="labels().boolFalse" />
      </nz-select>
    </div>
  `,
})
export class AdaptBooleanFilterField<
  TRow,
> extends AdaptBooleanFilterFieldModel<TRow> {
  protected readonly id = injectElementId("adapttable-filter");

  protected readonly hiddenLabel = HIDDEN_LABEL;

  protected readonly stack = FIELD_STACK;
}

/** The choices of a select or checkbox field, following its definition. */

/** A single-choice filter. @internal */
@Component({
  selector: "adapt-select-filter-field",
  imports: [
    AdaptFilterOptionsError,
    AdaptOverlayOrigin,
    FormsModule,
    NzSelectModule,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: "display: contents" },
  template: `
    @let value = current();
    <div data-adapttable-part="filter-field" [style]="stack">
      <label data-adapttable-part="filter-label" [for]="id">{{
        caption()
      }}</label>
      <nz-select
        adaptOverlayOrigin
        nzSize="default"
        data-adapttable-part="filter-select"
        [nzId]="id"
        [nzLoading]="options().loading"
        [nzNotFoundContent]="labels().checklistNoValues"
        [ngModel]="value"
        (ngModelChange)="source().setExtra(def().key, $event)"
      >
        @if (options().loading) {
          <nz-option nzValue="" nzLabel="…" [nzDisabled]="true" />
        } @else {
          <nz-option nzValue="" [nzLabel]="labels().filterAll" />
          @for (option of options().options; track option.value) {
            <nz-option [nzValue]="option.value" [nzLabel]="option.label" />
          }
        }
      </nz-select>
      <adapt-filter-options-error
        [error]="options().error"
        [labels]="labels()"
      />
    </div>
  `,
})
export class AdaptSelectFilterField<
  TRow,
> extends AdaptSelectFilterFieldModel<TRow> {
  protected readonly id = injectElementId("adapttable-filter");

  protected readonly hiddenLabel = HIDDEN_LABEL;

  protected readonly stack = FIELD_STACK;
}

/** A multi-choice filter drawn as checkboxes. @internal */
@Component({
  selector: "adapt-multi-select-filter-field",
  imports: [AdaptFilterOptionsError, FormsModule, NzCheckboxModule],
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
        style="display: flex; flex-direction: column; gap: 8px; overflow: auto"
        [style.max-height.px]="listHeight"
      >
        @if (options().loading) {
          <span>…</span>
        } @else {
          @for (option of options().options; track option.value) {
            <label
              nz-checkbox
              data-adapttable-part="filter-checkbox"
              [ngModel]="selected().includes(option.value)"
              (ngModelChange)="toggle(option.value, $event)"
            >
              {{ option.label }}
            </label>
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
  protected readonly hiddenLabel = HIDDEN_LABEL;

  protected readonly stack = FIELD_STACK.replace(
    "grid-column: 1 / -1",
    "grid-column: auto"
  );
}

/** A range bound with a real numeric spinner or themed date input. @internal */
@Component({
  selector: "adapt-range-filter-value",
  imports: [AdaptAttrs, FormsModule, NzInputModule, NzInputNumberModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: "display: contents" },
  template: `
    @if (type() === "number") {
      <label [for]="id" [style]="hiddenLabel">{{ label() }}</label>
      <nz-input-number
        #numeric
        [adaptAttrs]="{ 'aria-valuenow': numberValue() }"
        [adaptAttrsTarget]="numberTarget"
        [nzControls]="false"
        nzSize="default"
        [nzId]="id"
        [nzPlaceHolder]="label()"
        data-adapttable-part="filter-input"
        style="flex: 1 1 7rem; min-width: 7rem"
        [ngModel]="numberValue()"
        (ngModelChange)="writeNumber($event)"
      />
    } @else {
      <input
        nz-input
        nzSize="default"
        data-adapttable-part="filter-input"
        style="flex: 1 1 7rem; min-width: 7rem"
        [type]="type()"
        [attr.placeholder]="label()"
        [attr.aria-label]="label()"
        [value]="value()"
        (input)="valueChange.emit($any($event.target).value)"
      />
    }
  `,
})
export class AdaptRangeFilterValue {
  readonly type = input.required<string>();
  readonly label = input.required<string>();
  readonly value = input.required<string>();
  readonly valueChange = output<string>();
  protected readonly id = injectElementId("adapttable-filter");
  protected readonly hiddenLabel = HIDDEN_LABEL;
  protected readonly numberValue = computed(() =>
    this.value() === "" ? null : Number(this.value())
  );
  private readonly numberElement = viewChild<
    ElementRef<HTMLElement>,
    ElementRef<HTMLElement>
  >("numeric", { read: ElementRef });
  protected readonly numberTarget = () =>
    this.numberElement()?.nativeElement.querySelector<HTMLInputElement>(
      "input"
    ) ?? null;

  protected writeNumber(value: number | null): void {
    this.valueChange.emit(value === null ? "" : String(value));
  }
}

/** An operator-first number or date range. @internal */
@Component({
  selector: "adapt-range-filter-field",
  imports: [
    AdaptAttrs,
    AdaptOverlayOrigin,
    AdaptRangeFilterValue,
    FormsModule,
    NzInputNumberModule,
    NzSelectModule,
  ],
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
        <label [for]="id + '-operator'" [style]="hiddenLabel">{{
          labels().operator
        }}</label>
        <nz-select
          adaptOverlayOrigin
          nzSize="default"
          [nzId]="id + '-operator'"
          data-adapttable-part="filter-operator"
          style="flex: 0 0 8.5rem; width: 8.5rem"
          [ngModel]="w.op ?? ''"
          (ngModelChange)="pickOp($event)"
        >
          <nz-option nzValue="" [nzLabel]="l.operator" />
          @for (op of w.ops; track op) {
            <nz-option [nzValue]="op" [nzLabel]="opLabel(op)" />
          }
        </nz-select>
        @if (w.arity === "two") {
          <adapt-range-filter-value
            [type]="w.inputType"
            [label]="l.from"
            [value]="w.a"
            (valueChange)="w.write(w.op, $event, w.b)"
          />
          <adapt-range-filter-value
            [type]="w.inputType"
            [label]="l.to"
            [value]="w.b"
            (valueChange)="w.write(w.op, w.a, $event)"
          />
        }
        @if (w.op === "relative") {
          @let token = relative();
          <label [for]="id + '-preset'" [style]="hiddenLabel">{{
            l.opRelative
          }}</label>
          <nz-select
            adaptOverlayOrigin
            nzSize="default"
            [nzId]="id + '-preset'"
            data-adapttable-part="filter-input"
            style="flex: 1 1 8.5rem; min-width: 8.5rem"
            [ngModel]="token.preset"
            (ngModelChange)="pickPreset($event)"
          >
            @for (preset of presets; track preset) {
              <nz-option [nzValue]="preset" [nzLabel]="presetLabel(preset)" />
            }
          </nz-select>
          @if (token.preset === "last" || token.preset === "next") {
            <label [for]="id + '-count'" [style]="hiddenLabel">{{
              l.value
            }}</label>
            <nz-input-number
              #count
              [adaptAttrs]="{ 'aria-valuenow': token.n }"
              [adaptAttrsTarget]="countTarget"
              [nzControls]="false"
              nzSize="default"
              [nzId]="id + '-count'"
              [nzMin]="1"
              data-adapttable-part="filter-input"
              style="flex: 0 0 4.5rem; width: 4.5rem"
              [ngModel]="token.n"
              (ngModelChange)="pickCount($event)"
            />
          }
        }
        @if (
          w.op !== undefined &&
          w.op !== "relative" &&
          w.arity !== "none" &&
          w.arity !== "two"
        ) {
          <adapt-range-filter-value
            [type]="w.inputType"
            [label]="l.value"
            [value]="w.a"
            (valueChange)="w.write(w.op, $event, '')"
          />
        }
      </div>
    </fieldset>
  `,
})
export class AdaptRangeFilterField<
  TRow,
> extends AdaptRangeFilterFieldModel<TRow> {
  protected readonly hiddenLabel = HIDDEN_LABEL;

  protected readonly stack = FIELD_STACK;

  private readonly countElement = viewChild<
    ElementRef<HTMLElement>,
    ElementRef<HTMLElement>
  >("count", { read: ElementRef });

  protected readonly countTarget = () =>
    this.countElement()?.nativeElement.querySelector<HTMLInputElement>(
      "input"
    ) ?? null;
}

/**
 * The auto-built filter form: one NG-ZORRO field per definition.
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

/** The NG-ZORRO searchable checklist field. @internal */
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

/** The NG-ZORRO text filter: its operator and its value. @public */
export const textFilterWidget: FilterWidget = {
  kinds: ["text"],
  render: AdaptTextFilterField,
};
/** The NG-ZORRO yes/no filter. @public */
export const booleanFilterWidget: FilterWidget = {
  kinds: ["boolean"],
  render: AdaptBooleanFilterField,
};
/** The NG-ZORRO single-choice filter. @public */
export const selectFilterWidget: FilterWidget = {
  kinds: ["select"],
  render: AdaptSelectFilterField,
};
/** The NG-ZORRO multiple-choice filter. @public */
export const multiSelectFilterWidget: FilterWidget = {
  kinds: ["multiSelect"],
  render: AdaptMultiSelectFilterField,
};
/** The NG-ZORRO searchable checklist filter. @public */
export const checklistFilterWidget: FilterWidget = {
  kinds: ["checklist"],
  render: AdaptChecklistFilterField,
};
/** The NG-ZORRO operator-first number and date range filter. @public */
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
