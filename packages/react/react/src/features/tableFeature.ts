/**
 * Feature composition — one registration surface for built-in modules and
 * host plugins.
 *
 * A bundler follows imports, not prop values, so an adapter `<DataTable>`
 * that statically imports every feature it *might* render ships them all.
 * The `features` array moves the enable-switch onto the consumer's import:
 * `features={[rowReorder(fn)]}` from `@adapttable/<kit>/row-reorder`, and
 * that import is the only way in — a table pays for what it names.
 *
 * The same {@link TableFeature} carries `setup(host)` so custom filter
 * types, editors, aggregators, exporters, menu items, panels and commands
 * register here rather than through a parallel API.
 */

import {
  type Aggregator,
  type ColumnMenuActionContext,
  type ColumnMenuItem,
  type ColumnMenuRow,
  type Command,
  type ContextMenuItem,
  type ContextMenuTarget,
  type CustomCellEditorRender,
  type ExportWriter,
  type FilterTypeSpec,
  type NeutralFeatureHost,
  type TableLabels,
} from "@adapttable/core";
import {
  type ContrastRules,
  type FeatureApplyInput,
  type FeatureLocaleLabels,
  type FeaturePatch,
  getAppliedFeatures as coreGetAppliedFeatures,
  type NoCall,
  type PatchFeature,
} from "@adapttable/core/binding";

import type { SidePanelEntry } from "../layout/SidePanelChrome";
import type { FeatureProviderContribution, FeatureRender } from "./providers";

export type { SidePanelEntry } from "../layout/SidePanelChrome";
export type { Command } from "@adapttable/core";
export type { ContextMenuItem, ContextMenuTarget } from "@adapttable/core";
export type { Aggregator } from "@adapttable/core";
export type {
  ColumnMenuAction,
  ColumnMenuActionContext,
  ColumnMenuItem,
  ColumnMenuRow,
} from "@adapttable/core";
export type { CustomCellEditorRender } from "@adapttable/core";
export type { ExportWriter } from "@adapttable/core";
export type { FilterTypeSpec } from "@adapttable/core";
export type {
  FeatureApplyInput,
  FeaturePatch,
  NoCall,
} from "@adapttable/core/binding";

/**
 * One composed feature — a built-in factory or a host plugin.
 *
 * `apply` maps factory options into internal table configuration. `setup` is
 * live-host registration; built-ins and plugins share it, on this same
 * object, in the same array.
 *
 * @public
 */
export interface TableFeature<TRow = unknown> extends PatchFeature<TRow> {
  /** Stable id (`"row-reorder"`, `"grouping"`, a host plugin's name). */
  readonly id: string;
  /** Merge this feature's configuration into the table. Later features win. */
  apply?(input: FeatureApplyInput<TRow>): FeaturePatch<TRow>;
  /**
   * Register against the live table. Built-in features and host plugins
   * share this method — custom filter types, editors, aggregators,
   * exporters, menu items, panels and commands all go through the host.
   *
   * Registration only: it runs during render and may run for a render React
   * discards, so it acquires nothing. A resource belongs in `mount`.
   */
  setup?(host: TableFeatureHost<TRow>): void;
  /**
   * Acquire what outlives a render — a subscription, a preload, a timer —
   * once the table has mounted, and return what releases it. The table
   * keeps it while the feature is composed: an ordinary change to the
   * feature's options hands `context.feature()` the new declaration, and
   * only removing the feature, changing its `dependencies` or unmounting the
   * table releases it, exactly once.
   */
  mount?(context: FeatureMountContext<TRow>): void | (() => void);
  /** Values that, when any changes, replace the feature's mounted resource. */
  readonly dependencies?: readonly unknown[];
  /**
   * The React component this feature needs in the tree.
   *
   * `apply` and `setup` run inside a render that has already happened, so
   * neither can add a hook. A feature whose behaviour IS a hook contributes a
   * provider instead: mounting it is the legal way to add hooks, and not
   * importing it is what keeps them out of the graph.
   */
  readonly provider?: FeatureProviderContribution;
  /**
   * Where the table's view is kept, mounted around every other provider so
   * they all keep their part of it in the same place. One feature of a table
   * decides: the last by id, so `url-state` stands before `saved-views`.
   */
  readonly viewProvider?: FeatureProviderContribution;
  /**
   * Named positions this feature draws into, built with `slotRender`.
   *
   * The table computes each slot's props and asks; what appears there is the
   * feature's own kit components, which is what keeps a kit's pixels out of a
   * table that never imported the feature.
   */
  readonly renders?: readonly FeatureRender<never>[];
}

/**
 * What a feature's {@link TableFeature.mount} receives.
 *
 * @public
 */
export interface FeatureMountContext<TRow = unknown> {
  /** The feature's current declaration, with its latest options. */
  feature(): TableFeature<TRow>;
}

/**
 * What a row-independent feature's mount receives.
 *
 * @public
 */
export interface StaticFeatureMountContext {
  /** The feature's current declaration, with its latest options. */
  feature(): StaticTableFeature;
}

/**
 * What a feature can register when it knows nothing about the rows.
 *
 * The full host's column-menu and context-menu registrations are shaped by
 * `TRow` and are what makes {@link TableFeatureHost} invariant; a feature that
 * needs neither is genuinely row-independent, and this is the host it sees.
 *
 * @public
 */
export type StaticFeatureHost = Omit<
  TableFeatureHost<never>,
  "registerColumnMenuAction" | "registerContextMenuItems" | "__row"
>;

/**
 * A feature that says nothing about the row type.
 *
 * `grouping("team")`, `virtualize()` and `columnMenu()` are the same feature
 * whatever the table holds, so they carry no `TRow` at all and compose into
 * any `<DataTable>` with no annotation — which is what the documented
 * `features={[grouping("team"), virtualize()]}` needs in order to compile.
 * A row-AWARE factory (`rowReorder(fn)`, `editing(save)`) still returns
 * {@link TableFeature} and still infers its row type from its own callback,
 * so putting one in the wrong table remains an error that names the feature.
 *
 * @public
 */
export interface StaticTableFeature {
  /** Stable id, exactly as {@link TableFeature.id}. */
  readonly id: string;
  /** Merge internal configuration, exactly as {@link TableFeature.apply}. */
  apply?(input: FeatureApplyInput<never>): FeaturePatch<unknown>;
  /**
   * Loads the strings it draws in another language. A kit that follows its
   * UI library's language calls it beside the table's own strings.
   */
  readonly localeLabels?: FeatureLocaleLabels;
  /** The high-contrast rules for what it draws. */
  readonly contrast?: ContrastRules;
  /** Where its fills sit in a slot several features fill; lower first. */
  readonly rank?: number;
  /** Register against the live table, minus the row-shaped seams. */
  setup?(host: StaticFeatureHost): void;
  /** Acquire what outlives a render, exactly as {@link TableFeature.mount}. */
  mount?(context: StaticFeatureMountContext): void | (() => void);
  /** Values that replace the mounted resource, as {@link TableFeature.dependencies}. */
  readonly dependencies?: readonly unknown[];
  /** The React component this feature needs, as {@link TableFeature.provider}. */
  readonly provider?: FeatureProviderContribution;
  /** Where the view is kept, as {@link TableFeature.viewProvider}. */
  readonly viewProvider?: FeatureProviderContribution;
  /** Named positions this feature draws into, as {@link TableFeature.renders}. */
  readonly renders?: readonly FeatureRender<never>[];
}

/**
 * What a row-aware factory promises while its row type is still open: a
 * feature that waits for the table's row.
 *
 * A factory lists it as a form that takes `NoCall`. TypeScript then reads
 * the factory's callbacks after it knows the row of the table they are
 * written in, so `features={[editing((row) => save(row.id))]}` needs no
 * annotation.
 *
 * @public
 */
export interface RowTypedFeature<TRow> extends TableFeature<TRow> {
  /** Type only. No feature is callable. */
  (row: TRow): never;
}

/**
 * A row-aware factory whose callbacks take their row type from the table the
 * feature is written in.
 *
 * @public
 */
export type RowTypedFactory<TFactory> =
  /** The row is the table's own when the feature is written inside it. */
  (<TRow>(...form: NoCall) => RowTypedFeature<TRow>) & TFactory;

/**
 * The live table a {@link TableFeature.setup} registers against.
 *
 * Every extension seam — filter types, editors, aggregators, exporters,
 * menu items, panels, commands — lands here so a built-in is not a
 * special case.
 *
 * @public
 */
export interface TableFeatureHost<
  TRow = unknown,
> extends NeutralFeatureHost<TRow> {
  /** Register a filter type for this table. */
  registerFilterType(spec: FilterTypeSpec): void;
  /** Extend a registered filter type for this table. */
  extendFilterType(type: string, patch: Partial<FilterTypeSpec>): void;
  /**
   * Named custom editor. `column.editor` as that string resolves to
   * `{ type: "custom", render }` through the same `resolveCellEditor`
   * path built-ins use.
   */
  registerEditor(type: string, render: CustomCellEditorRender): void;
  /**
   * Named aggregator. `aggregate` looks this up after the built-in
   * names, so a plugin `"distinct"` is not a second API beside `Aggregator`.
   */
  registerAggregator(name: string, aggregator: Aggregator): void;
  /** Same `ExportWriter` as `exportCsv.writer`. */
  registerWriter(writer: ExportWriter): void;
  /**
   * Extra Columns-menu actions, appended after the built-ins. The factory
   * sees the same row and context the built-in actions do.
   */
  registerColumnMenuAction(
    factory: (
      row: ColumnMenuRow<TRow>,
      ctx: ColumnMenuActionContext<TRow>
    ) => ColumnMenuItem | readonly ColumnMenuItem[] | undefined
  ): void;
  /** Same `SidePanelEntry` as `sidePanel.panels`. */
  registerPanel(panel: SidePanelEntry): void;
  /** Same `Command` as `commandPalette.commands`. */
  registerCommand(command: Command): void;
  /** Same extra-items factory as `contextMenu.items`. */
  registerContextMenuItems(
    items: (target: ContextMenuTarget<TRow>) => readonly ContextMenuItem[]
  ): void;
  /**
   * Phantom marker that pins the row type; never read at runtime. Read
   * contravariantly, for the same reason `FeaturePatch.__row` is: a
   * feature that registers nothing row-shaped fits any table, and one built
   * for the wrong row still does not.
   */
  readonly __row?: (row: TRow) => void;
}

/** Features that produced this resolved props object, if any. */
export function getAppliedFeatures(
  props: object
): readonly TableFeature[] | undefined {
  return coreGetAppliedFeatures<TableFeature>(props);
}

/**
 * The strings a table's composed features draw, in composition order.
 *
 * @param props - Props the table's features were applied to.
 * @returns Each composed feature's strings.
 *
 * @public
 */
export function featureLabelsFor(props: {
  readonly featureLabels?: readonly Partial<TableLabels>[];
}): readonly Partial<TableLabels>[] {
  return props.featureLabels ?? NO_FEATURE_LABELS;
}

const NO_FEATURE_LABELS: readonly Partial<TableLabels>[] = [];

export {
  applyTableFeatures,
  rememberAppliedFeatures,
} from "@adapttable/core/binding";
