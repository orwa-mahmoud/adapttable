/**
 * The live feature host: what `setup(host)` registers against, and the
 * lifecycle around it.
 *
 * A table creates one host per composed feature list, runs every feature's
 * `setup` against it, reads the collected registrations as its
 * {@link FeatureHostState}, and disposes it when the table goes away or the
 * list changes. Every binding does exactly this, so the host is core's.
 */
import type { Command } from "../actions/commandRegistry";
import type { Aggregator } from "../contracts/columns";
import type { CustomCellEditorRender } from "../editing/cellEditing";
import type { ExportWriterOption } from "../export/deferredWriter";
import type { FilterTypeSpec } from "../filters/filterRegistry";
import type {
  ColumnMenuActionFactory,
  ContextMenuItemsFactory,
  FeatureHostState,
  FilterTypeExtend,
  SidePanelEntry,
} from "./currentHost";
import type { GroupingContribution } from "./featureContribution";

/**
 * The registrations a feature's `setup(host)` makes, collected for one table.
 *
 * `TPanel` is the binding's side-panel entry: core knows a panel by its key,
 * and the binding adds what the panel shows.
 *
 * @typeParam TRow - The row type.
 * @typeParam TPanel - The binding's side-panel entry.
 *
 * @public
 */
export class LiveFeatureHost<
  TRow = unknown,
  TPanel extends SidePanelEntry = SidePanelEntry,
> implements FeatureHostState<TRow> {
  /** Filter types features registered. */
  readonly filterTypes: FilterTypeSpec[] = [];
  /** Patches queued against existing filter types. */
  readonly filterExtends: FilterTypeExtend[] = [];
  /** Custom cell editors, by editor name. */
  readonly editors = new Map<string, CustomCellEditorRender>();
  /** Aggregators, by aggregate name. */
  readonly aggregators = new Map<string, Aggregator>();
  /** Export writers features added. */
  readonly writers: ExportWriterOption[] = [];
  /** Factories that add entries to the column menu. */
  readonly columnMenuActions: ColumnMenuActionFactory<TRow>[] = [];
  /** Side-panel tabs features added. */
  readonly panels: TPanel[] = [];
  /** Commands features added to the palette. */
  readonly commands: Command[] = [];
  /** Factories that add entries to the right-click menus. */
  readonly contextMenuItems: ContextMenuItemsFactory<TRow>[] = [];
  private readonly disposers: (() => void)[] = [];
  private readonly groupingById = new Map<string, GroupingContribution<TRow>>();
  private readonly groupingOrder: string[] = [];
  private readonly featureDisposers = new Map<string, (() => void)[]>();
  private disposed = false;

  /**
   * Publish one feature's grouping contribution.
   *
   * A later call wins, including a re-add of the same id. Unrelated
   * registrations on this host are left alone.
   */
  contributeGrouping(
    id: string,
    contribution: GroupingContribution<TRow>
  ): void {
    if (this.disposed) return;
    const index = this.groupingOrder.indexOf(id);
    if (index >= 0) this.groupingOrder.splice(index, 1);
    this.groupingOrder.push(id);
    this.groupingById.set(id, contribution);
  }

  /**
   * The grouping contribution the runtime projects: the last feature that
   * still owns one.
   */
  groupingContribution(): GroupingContribution<TRow> | undefined {
    for (let index = this.groupingOrder.length - 1; index >= 0; index--) {
      const id = this.groupingOrder[index];
      if (id === undefined) continue;
      const contribution = this.groupingById.get(id);
      if (contribution) return contribution;
    }
    return undefined;
  }

  /** Run `cleanup` when this feature is released or the host is disposed. */
  onFeatureDispose(id: string, cleanup: () => void): void {
    if (this.disposed) return;
    const owned = this.featureDisposers.get(id) ?? [];
    owned.push(cleanup);
    this.featureDisposers.set(id, owned);
    this.disposers.push(cleanup);
  }

  /**
   * Drop one feature's grouping and run only its cleanups.
   *
   * Registrations and contributions from other features stay.
   */
  releaseFeature(id: string): void {
    if (this.disposed) return;
    this.groupingById.delete(id);
    const index = this.groupingOrder.indexOf(id);
    if (index >= 0) this.groupingOrder.splice(index, 1);
    const cleanups = this.featureDisposers.get(id);
    this.featureDisposers.delete(id);
    if (!cleanups) return;
    let failed = false;
    let firstError: unknown;
    for (const cleanup of cleanups) {
      const at = this.disposers.indexOf(cleanup);
      if (at >= 0) this.disposers.splice(at, 1);
      try {
        cleanup();
      } catch (error) {
        if (!failed) {
          failed = true;
          firstError = error;
        }
      }
    }
    if (failed) throw firstError;
  }

  /** Run `cleanup` when the host is disposed. */
  onDispose(cleanup: () => void): void {
    this.disposers.push(cleanup);
  }
  /** Register a filter type for this table. */
  registerFilterType(spec: FilterTypeSpec): void {
    this.filterTypes.push(spec);
  }
  /** Extend a registered filter type for this table. */
  extendFilterType(type: string, patch: Partial<FilterTypeSpec>): void {
    this.filterExtends.push({ type, patch });
  }
  /** Register a named custom cell editor. */
  registerEditor(type: string, render: CustomCellEditorRender): void {
    this.editors.set(type, render);
  }
  /** Register a named aggregator. */
  registerAggregator(name: string, aggregator: Aggregator): void {
    this.aggregators.set(name, aggregator);
  }
  /** Register an export writer. */
  registerWriter(writer: ExportWriterOption): void {
    this.writers.push(writer);
  }
  /** Append entries to the column menu. */
  registerColumnMenuAction(factory: ColumnMenuActionFactory<TRow>): void {
    this.columnMenuActions.push(factory);
  }
  /** Add a side-panel tab. */
  registerPanel(panel: TPanel): void {
    this.panels.push(panel);
  }
  /** Add a command to the palette. */
  registerCommand(command: Command): void {
    this.commands.push(command);
  }
  /** Append entries to the right-click menus. */
  registerContextMenuItems(items: ContextMenuItemsFactory<TRow>): void {
    this.contextMenuItems.push(items);
  }
  /**
   * Run every cleanup once, then rethrow the first failure, if any.
   * Later calls do nothing.
   */
  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    let failed = false;
    let firstError: unknown;
    for (const cleanup of this.disposers) {
      try {
        cleanup();
      } catch (error) {
        if (!failed) {
          failed = true;
          firstError = error;
        }
      }
    }
    this.groupingById.clear();
    this.groupingOrder.length = 0;
    this.featureDisposers.clear();
    if (failed) throw firstError;
  }
}

/**
 * The host of a table whose features register nothing. Shared, and never
 * disposed.
 *
 * @public
 */
export const EMPTY_FEATURE_HOST: FeatureHostState =
  /* @__PURE__ */ new LiveFeatureHost();

/**
 * Anything that can register against a {@link LiveFeatureHost}.
 *
 * @public
 */
export interface FeatureSetup<TRow, TPanel extends SidePanelEntry> {
  /**
   * Register against the live table. Registration only: it may run during
   * render, so it acquires nothing; a resource belongs in the feature's
   * `mount`.
   */
  setup?(host: LiveFeatureHost<TRow, TPanel>): void;
}

/**
 * Run every feature's `setup` against a fresh host.
 *
 * A list with no `setup` shares {@link EMPTY_FEATURE_HOST}, so a table that
 * composes nothing registrable allocates nothing.
 * If setup fails, run all registered cleanups and rethrow that setup failure.
 *
 * @param features - The composed features, in array order.
 * @returns The host the table reads registrations from.
 *
 * @public
 */
export function createFeatureHost<
  TPanel extends SidePanelEntry = SidePanelEntry,
>(
  features: readonly FeatureSetup<unknown, TPanel>[] | undefined
): FeatureHostState {
  if (!features?.some((feature) => feature.setup != null)) {
    return EMPTY_FEATURE_HOST;
  }
  const host = new LiveFeatureHost<unknown, TPanel>();
  try {
    for (const feature of features) {
      const returned: unknown = feature.setup?.(host);
      if (typeof returned === "function") {
        throw new TypeError(
          "A feature's setup returned a cleanup function. setup only registers; acquire the resource in the feature's mount and return its cleanup there."
        );
      }
    }
  } catch (error) {
    try {
      host.dispose();
    } catch {
      // Every cleanup ran; preserve the setup error that caused the rollback.
    }
    throw error;
  }
  return host;
}

/**
 * Dispose a host {@link createFeatureHost} returned. The shared empty host
 * is left alone.
 *
 * @public
 */
export function disposeFeatureHost(host: FeatureHostState): void {
  if (host instanceof LiveFeatureHost && host !== EMPTY_FEATURE_HOST) {
    host.dispose();
  }
}
