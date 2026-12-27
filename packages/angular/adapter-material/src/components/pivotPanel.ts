/**
 * The pivot configuration panel, in Material controls.
 *
 * The fieldset and legend are not decoration: they tell a screen reader which
 * zone a field belongs to, which is the whole question this panel answers.
 */
import type { TableLabels } from "@adapttable/angular";
import {
  AdaptPivotPanelChrome,
  type AggregateName,
  type PivotConfig,
  type PivotField,
  type PivotPanelSlots,
  type PivotZone,
} from "@adapttable/angular/pivot";
import { NgTemplateOutlet } from "@angular/common";
import {
  ChangeDetectionStrategy,
  Component,
  input,
  type TemplateRef,
} from "@angular/core";
import { MatButtonModule } from "@angular/material/button";
import { MatFormFieldModule } from "@angular/material/form-field";
import { MatInputModule } from "@angular/material/input";

/** What the panel surface receives. */
interface SurfaceProps {
  readonly children?: TemplateRef<unknown>;
  readonly className?: string;
}

/** What one zone receives. */
interface ZoneProps {
  readonly zone: PivotZone;
  readonly label: string;
  readonly children?: TemplateRef<unknown>;
}

/** What one field row receives. */
interface FieldProps {
  readonly label: string;
  readonly onMoveUp?: () => void;
  readonly onMoveDown?: () => void;
  readonly onRemove: () => void;
  readonly moveUpLabel: string;
  readonly moveDownLabel: string;
  readonly removeLabel: string;
  readonly aggregation?: TemplateRef<unknown>;
}

/** What the add control receives. */
interface AddProps {
  readonly label: string;
  readonly options: readonly PivotField[];
  readonly onAdd: (key: string) => void;
}

/** What the aggregation chooser receives. */
interface AggProps {
  readonly label: string;
  readonly value: AggregateName;
  readonly options: readonly AggregateName[];
  readonly optionLabels: Readonly<Partial<Record<AggregateName, string>>>;
  readonly onChange: (next: AggregateName) => void;
}

/** The panel body. */
@Component({
  selector: "adapt-pivot-surface",
  imports: [NgTemplateOutlet],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<div
    data-adapttable-part="pivot-panel"
    [class]="props().className"
  >
    @if (props().children; as children) {
      <ng-container [ngTemplateOutlet]="children" />
    }
  </div>`,
})
class AdaptPivotSurface {
  /** The zone list and the class the host asked for. */
  readonly props = input.required<SurfaceProps>();
}

/** One titled zone. */
@Component({
  selector: "adapt-pivot-zone",
  imports: [NgTemplateOutlet],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<fieldset
    data-adapttable-part="pivot-zone"
    [attr.data-pivot-zone]="props().zone"
  >
    <legend>{{ props().label }}</legend>
    @if (props().children; as children) {
      <ng-container [ngTemplateOutlet]="children" />
    }
  </fieldset>`,
  styles: [
    `
      fieldset {
        box-sizing: border-box;
        block-size: 100%;
        min-inline-size: 0;
        margin: 0;
        padding: 0.25rem 0.75rem 0.75rem;
        border: 1px solid var(--mat-sys-outline-variant, #cac4d0);
        border-radius: var(--mat-sys-corner-medium, 12px);
      }
      legend {
        float: none;
        inline-size: auto;
        margin: 0;
        padding-inline: 0.25rem;
        font-size: 0.875rem;
        font-weight: 600;
      }
    `,
  ],
})
class AdaptPivotZone {
  /** The zone's caption and its fields. */
  readonly props = input.required<ZoneProps>();
}

/** One field, with buttons that move it and a control that removes it. */
@Component({
  selector: "adapt-pivot-field",
  imports: [MatButtonModule, NgTemplateOutlet],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<div data-adapttable-part="pivot-field">
    <span>{{ props().label }}</span>
    @if (props().aggregation; as aggregation) {
      <ng-container [ngTemplateOutlet]="aggregation" />
    }
    <button
      mat-button
      type="button"
      [attr.aria-label]="props().moveUpLabel + ': ' + props().label"
      [disabled]="!props().onMoveUp"
      (click)="props().onMoveUp?.()"
    >
      ↑
    </button>
    <button
      mat-button
      type="button"
      [attr.aria-label]="props().moveDownLabel + ': ' + props().label"
      [disabled]="!props().onMoveDown"
      (click)="props().onMoveDown?.()"
    >
      ↓
    </button>
    <button
      mat-button
      type="button"
      [attr.aria-label]="props().removeLabel + ': ' + props().label"
      (click)="props().onRemove()"
    >
      ✕
    </button>
  </div>`,
  styles: [
    `
      div {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 0.25rem;
        margin-block-end: 0.5rem;
      }
      span {
        margin-inline-end: auto;
      }
    `,
  ],
})
class AdaptPivotField {
  /** The field and the actions on it. */
  readonly props = input.required<FieldProps>();
}

/** The control that adds a field to a zone. */
@Component({
  imports: [MatFormFieldModule, MatInputModule],
  selector: "adapt-pivot-add",
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<mat-form-field appearance="outline" subscriptSizing="dynamic"
    ><select
      matNativeControl
      [attr.aria-label]="props().label"
      [disabled]="props().options.length === 0"
      (change)="add($event)"
    >
      <option value="">{{ props().label }}</option>
      @for (option of props().options; track option.key) {
        <option [value]="option.key">{{ option.label }}</option>
      }
    </select></mat-form-field
  >`,
})
class AdaptPivotAdd {
  /** The fields that can still be added. */
  readonly props = input.required<AddProps>();

  /** Add the chosen field, then show the prompt again. */
  protected add(event: Event): void {
    const select = event.target as HTMLSelectElement;
    const key = select.value;
    select.value = "";
    if (key) this.props().onAdd(key);
  }
}

/** The aggregation chooser on a measure. */
@Component({
  imports: [MatFormFieldModule, MatInputModule],
  selector: "adapt-pivot-agg",
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<mat-form-field appearance="outline" subscriptSizing="dynamic"
    ><select
      matNativeControl
      [attr.aria-label]="props().label"
      [value]="props().value"
      (change)="change($event)"
    >
      @for (option of props().options; track option) {
        <option [value]="option" [selected]="option === props().value">
          {{ props().optionLabels[option] ?? option }}
        </option>
      }
    </select></mat-form-field
  >`,
})
class AdaptPivotAgg {
  /** The current aggregation and the ones it can become. */
  readonly props = input.required<AggProps>();

  /** Report the chosen aggregation. */
  protected change(event: Event): void {
    const value = (event.target as HTMLSelectElement).value as AggregateName;
    this.props().onChange(value);
  }
}

/** Native controls. A const after the classes, so each class exists. */
const PIVOT_SLOTS: PivotPanelSlots = {
  Surface: AdaptPivotSurface,
  Zone: AdaptPivotZone,
  Field: AdaptPivotField,
  Add: AdaptPivotAdd,
  Agg: AdaptPivotAgg,
};

/**
 * Configure a pivot: three zones, and buttons that move fields between them.
 *
 * @public
 */
@Component({
  selector: "adapt-pivot-panel",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [AdaptPivotPanelChrome],
  template: `<adapt-pivot-panel-chrome
    [fields]="fields()"
    [config]="config()"
    [onChange]="onChange()"
    [labels]="labels()"
    [className]="className()"
    [slots]="slots"
  />`,
})
export class AdaptPivotPanel {
  /** Every field the user can pivot on. */
  readonly fields = input.required<readonly PivotField[]>();
  /** The configuration being edited. */
  readonly config = input.required<PivotConfig>();
  /** Report a change. */
  readonly onChange = input.required<(next: PivotConfig) => void>();
  /** Labels; gaps fall back to English. */
  readonly labels = input<TableLabels | undefined>(undefined);
  /** Class for the surface. */
  readonly className = input<string | undefined>(undefined);

  /** This kit's native controls. */
  protected readonly slots = PIVOT_SLOTS;
}
