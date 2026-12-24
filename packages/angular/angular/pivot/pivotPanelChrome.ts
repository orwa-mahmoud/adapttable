/**
 * The pivot configuration panel: three lists, and a way to move fields
 * between them.
 *
 * Every pivot UI in every spreadsheet is drag-and-drop, and every one of them
 * is unusable without a mouse. Dragging is a fine way to express "put Team
 * above Region" and a terrible way to be the *only* way — so the panel is
 * built keyboard-first: each field carries buttons that move it, and the
 * result is a control anyone can drive with Tab and Enter. A kit that wants
 * dragging can add it on top; nothing here forbids it, and nothing here
 * depends on it.
 *
 * Structure, part names, ordering and labels live here. Every visible control
 * — the buttons, the selects, the surfaces they sit on — is a slot the
 * adapter fills with its own component. A slot's content is a template the
 * kit stamps, because an Angular slot cannot project children through the
 * control outlet.
 */
import { AdaptControl } from "@adapttable/angular/adapter";
import {
  type AggregateName,
  type PivotConfig,
  type PivotField,
  type PivotZone,
  type TableLabels,
} from "@adapttable/core";
import {
  aggregationNames,
  PIVOT_AGGREGATIONS,
  PIVOT_LABELS,
  pivotPanelZones,
  resolveFeatureLabels,
} from "@adapttable/core/binding";
import {
  assignField,
  moveField,
  type PivotZoneModel,
  removeField,
  setMeasureAgg,
} from "@adapttable/core/pivot";
import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  computed,
  EnvironmentInjector,
  inject,
  type Injector,
  input,
  type TemplateRef,
  type Type,
  viewChild,
} from "@angular/core";

/**
 * The kit-native pieces the panel is built from. Each receives its props
 * through a `props` input.
 *
 * @public
 */
export interface PivotPanelSlots {
  /** The panel body. */
  readonly Surface: Type<unknown>;
  /** One titled zone. */
  readonly Zone: Type<unknown>;
  /** One field in a zone. */
  readonly Field: Type<unknown>;
  /** The control that adds a field to a zone. */
  readonly Add: Type<unknown>;
  /** The aggregation chooser on a measure. */
  readonly Agg: Type<unknown>;
}

/** The strings the panel reads: the base strings and the pivot's own. */
const PIVOT_GROUPS = [PIVOT_LABELS] as const;

/** Resolved labels, so a child does not resolve them again. */
type Labels = ReturnType<typeof resolveFeatureLabels<typeof PIVOT_GROUPS>>;

const FIELD = '[data-adapttable-part="pivot-field"]';
const ZONE = '[data-adapttable-part="pivot-zone"]';
const USABLE =
  "button:not(:disabled),select:not(:disabled),input:not(:disabled)";

/**
 * Keep focus on the field a button of it moves, or where a removed one stood.
 * Call it as the button is pressed, before the configuration changes.
 *
 * @param step - How far the field moves in its zone; 0 when it is removed.
 * @param injector - An injector that outlives the field.
 */
function followField(step: -1 | 0 | 1, injector: Injector): void {
  const pressed = document.activeElement;
  const field = pressed?.closest(FIELD);
  const zone = field?.closest(ZONE);
  if (!pressed || !field || !zone) return;
  const index = [...zone.querySelectorAll(FIELD)].indexOf(field) + step;
  const button = [...field.querySelectorAll("button")].findIndex(
    (candidate) => candidate === pressed
  );
  afterNextRender(
    () => {
      const held = document.activeElement;
      if (held !== null && held !== document.body && held !== pressed) return;
      const fields = zone.querySelectorAll(FIELD);
      const next = fields[index] ?? fields[index - 1];
      const buttons = [...(next?.querySelectorAll("button") ?? [])];
      // At the end of its zone the field moves the other way only: that button
      // takes over, never the one that removes the field.
      const usable = [buttons[button], buttons[button - step], ...buttons].find(
        (candidate) => candidate?.disabled === false
      );
      (usable ?? zone.querySelector<HTMLElement>(USABLE))?.focus();
    },
    { injector }
  );
}

/**
 * One field row: its move and remove controls, and the aggregation chooser
 * when the field is a measure.
 *
 * @internal
 */
@Component({
  selector: "adapt-pivot-field-chrome",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [AdaptControl],
  template: `
    <ng-template #agg>
      @if (entry().aggregation !== undefined) {
        <ng-container
          [adaptControl]="slots().Agg"
          [adaptControlProps]="aggProps()"
        />
      }
    </ng-template>
    <ng-container
      [adaptControl]="slots().Field"
      [adaptControlProps]="fieldProps()"
    />
  `,
})
export class AdaptPivotFieldChrome {
  /** The field, and whether it can move. */
  readonly entry = input.required<PivotZoneModel["entries"][number]>();
  /** Which zone it sits in. */
  readonly zone = input.required<PivotZone>();
  /** The configuration being edited. */
  readonly config = input.required<PivotConfig>();
  /** Report a change. */
  readonly onChange = input.required<(next: PivotConfig) => void>();
  /** Resolved labels. */
  readonly labels = input.required<Labels>();
  /** The kit's field and aggregation controls. */
  readonly slots = input.required<PivotPanelSlots>();

  private readonly injector = inject(EnvironmentInjector);
  private readonly aggTpl = viewChild<TemplateRef<unknown>>("agg");

  /** Props for the aggregation chooser. Read only for a measure. */
  protected readonly aggProps = computed(() => ({
    label: this.labels().pivotAggregation,
    value: this.entry().aggregation,
    options: PIVOT_AGGREGATIONS,
    optionLabels: aggregationNames(this.labels()),
    onChange: (next: AggregateName) => {
      this.onChange()(setMeasureAgg(this.config(), this.entry().index, next));
    },
  }));

  /** Props for the kit's field row. */
  protected readonly fieldProps = computed(() => {
    const entry = this.entry();
    const zone = this.zone();
    const config = this.config();
    const change = this.onChange();
    const labels = this.labels();
    const move = (step: -1 | 1) => () => {
      followField(step, this.injector);
      change(moveField(config, zone, entry.index, step));
    };
    return {
      label: entry.label,
      "data-adapttable-part": "pivot-field" as const,
      moveUpLabel: labels.pivotMoveUp,
      moveDownLabel: labels.pivotMoveDown,
      removeLabel: labels.pivotRemove,
      onMoveUp: entry.canMoveUp ? move(-1) : undefined,
      onMoveDown: entry.canMoveDown ? move(1) : undefined,
      onRemove: () => {
        followField(0, this.injector);
        change(removeField(config, zone, entry.index));
      },
      aggregation: entry.aggregation === undefined ? undefined : this.aggTpl(),
    };
  });
}

/**
 * One zone: its fields, then the control that adds another.
 *
 * @internal
 */
@Component({
  selector: "adapt-pivot-zone-chrome",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [AdaptControl, AdaptPivotFieldChrome],
  template: `
    <ng-template #entries>
      @for (entry of zone().entries; track entry.key) {
        <adapt-pivot-field-chrome
          [entry]="entry"
          [zone]="zone().zone"
          [config]="config()"
          [onChange]="onChange()"
          [labels]="labels()"
          [slots]="slots()"
        />
      }
      <ng-container
        [adaptControl]="slots().Add"
        [adaptControlProps]="addProps()"
      />
    </ng-template>
    <ng-container
      [adaptControl]="slots().Zone"
      [adaptControlProps]="zoneProps()"
    />
  `,
})
export class AdaptPivotZoneChrome {
  /** The zone and its entries. */
  readonly zone = input.required<PivotZoneModel>();
  /** The configuration being edited. */
  readonly config = input.required<PivotConfig>();
  /** Report a change. */
  readonly onChange = input.required<(next: PivotConfig) => void>();
  /** Resolved labels. */
  readonly labels = input.required<Labels>();
  /** The kit's zone, field, add and aggregation controls. */
  readonly slots = input.required<PivotPanelSlots>();

  private readonly entriesTpl = viewChild<TemplateRef<unknown>>("entries");

  /** Props for the control that adds a field. */
  protected readonly addProps = computed(() => ({
    label: this.labels().pivotAdd,
    options: this.zone().addOptions,
    onAdd: (key: string) => {
      this.onChange()(assignField(this.config(), key, this.zone().zone));
    },
  }));

  /** Props for the kit's zone. */
  protected readonly zoneProps = computed(() => ({
    zone: this.zone().zone,
    label: this.zone().label,
    "data-adapttable-part": "pivot-zone" as const,
    children: this.entriesTpl(),
  }));
}

/**
 * The pivot configuration panel.
 *
 * @public
 */
@Component({
  selector: "adapt-pivot-panel-chrome",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [AdaptControl, AdaptPivotZoneChrome],
  template: `
    <ng-template #body>
      <div
        data-adapttable-part="pivot-zones"
        style="display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, max(20rem, calc((100% - 0.75rem) / 2))), 1fr)); gap: 0.75rem; width: 100%; min-width: 0;"
      >
        @for (zone of zones(); track zone.zone) {
          <div
            data-adapttable-part="pivot-zone-layout"
            style="display: grid; min-width: 0;"
            [style.grid-column]="zone.zone === 'measures' ? '1 / -1' : null"
          >
            <adapt-pivot-zone-chrome
              style="display: contents;"
              [zone]="zone"
              [config]="config()"
              [onChange]="onChange()"
              [labels]="resolved()"
              [slots]="slots()"
            />
          </div>
        }
      </div>
    </ng-template>
    <ng-container
      [adaptControl]="slots().Surface"
      [adaptControlProps]="surfaceProps()"
    />
  `,
})
export class AdaptPivotPanelChrome {
  /** Every field the user can pivot on. */
  readonly fields = input.required<readonly PivotField[]>();
  /** The configuration being edited. The panel never holds it. */
  readonly config = input.required<PivotConfig>();
  /** Report a change. */
  readonly onChange = input.required<(next: PivotConfig) => void>();
  /** Labels; gaps fall back to English. */
  readonly labels = input<TableLabels | undefined>(undefined);
  /** The kit's controls. */
  readonly slots = input.required<PivotPanelSlots>();
  /** Class for the kit's surface. */
  readonly className = input<string | undefined>(undefined);

  private readonly body = viewChild<TemplateRef<unknown>>("body");

  /** English where the host left a gap. */
  protected readonly resolved = computed(() =>
    resolveFeatureLabels(this.labels(), PIVOT_GROUPS)
  );

  /** The three zones, in panel order. */
  protected readonly zones = computed(() =>
    pivotPanelZones(
      this.fields(),
      this.config(),
      this.resolved(),
      aggregationNames(this.resolved())
    )
  );

  /** Props for the kit's surface. */
  protected readonly surfaceProps = computed(() => ({
    className: this.className(),
    "data-adapttable-part": "pivot-panel" as const,
    children: this.body(),
  }));
}
