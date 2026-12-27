/**
 * Development notices for a table given options that only a feature applies,
 * while it does not compose that feature.
 */
import type { ColumnDef } from "@adapttable/angular";
import type { FilterDef, TableSource } from "@adapttable/core";
import { devWarn, missingFeature } from "@adapttable/core/binding";

/** What a table was given that only `cards()` applies. */
export interface CardsUse<TRow> {
  readonly columns: readonly ColumnDef<TRow>[];
  readonly renderCard: unknown;
  readonly mobileBreakpoint: unknown;
  readonly forceMobile: unknown;
  readonly sortByOptions: unknown;
  /** Whether a view mode asks for the cards. */
  readonly cardsView: boolean;
}

/** Name the column option only the filter features read. */
export function warnMissingFilters<TRow>(
  columns: readonly ColumnDef<TRow>[]
): void {
  devWarn(() =>
    missingFeature({
      feature: "filters",
      entry: "/filters",
      uses: { "column.filter": columns.some((column) => column.filter) },
    })
  );
}

/** Name the column option only the editing features read. */
export function warnMissingEditing<TRow>(
  columns: readonly ColumnDef<TRow>[]
): void {
  devWarn(() =>
    missingFeature({
      feature: "editing",
      entry: "/editing",
      uses: {
        editable: columns.some((column) => Boolean(column.editable)),
      },
    })
  );
}

/** Name what only the phone cards read. */
export function warnMissingCards<TRow>(use: CardsUse<TRow>): void {
  const { columns, cardsView, ...options } = use;
  devWarn(() =>
    missingFeature({
      feature: "cards",
      entry: "/cards",
      uses: {
        ...options,
        mobileLabel: columns.some((column) => column.mobileLabel !== undefined),
        hideOnMobile: columns.some(
          (column) => column.hideOnMobile !== undefined
        ),
        'views({ mode: "cards" })': cardsView,
      },
    })
  );
}

/** Say where a table's `source` takes its starting state. */
export function warnUnreadDefaults(defaults: object | undefined): void {
  const given = Object.keys(defaults ?? {});
  if (given.length === 0) return;
  devWarn(
    `the table's \`defaults\` (${given.join(", ")}) start only rows given as \`data\`; a \`source\` starts from its own. Pass \`defaults\` to injectServerData() or the call that makes the source.`
  );
}

/**
 * Name the filters whose choices a table that holds no full dataset cannot
 * derive. A checklist lists the source's facet counts instead.
 */
export function warnUnlistedChoices<TRow>(
  columns: readonly ColumnDef<TRow>[],
  filters: readonly FilterDef<TRow>[] | undefined,
  { facets, isLoading, rows }: TableSource<TRow>
): void {
  // Facet counts come with the rows, so a checklist waits for them.
  const listed = (key = ""): boolean =>
    isLoading || rows.length === 0 || facets?.[key] !== undefined;
  devWarn(() =>
    [
      ...columns.map(({ key, filter }) => ({
        key,
        ...(typeof filter === "object" ? filter : {}),
      })),
      ...(filters ?? []),
    ]
      .filter(
        (filter: Partial<FilterDef<TRow>>) =>
          filter.options === "auto" &&
          !(filter.type === "checklist" && listed(filter.key))
      )
      .map(
        ({ key }) =>
          `filter "${key}" uses options: "auto" on a tier with no full dataset — provide an options array or loader.`
      )
  );
}

/** What a table was given for its actions column, and the code it has. */
export interface RowActionsUse {
  /** The composed features' merged options. */
  readonly options: Readonly<Record<string, unknown>>;
  readonly renderRowActions: unknown;
  /** What runs the host's actions, from `rowActions()`. */
  readonly run: unknown;
  /** The kit's buttons, from `rowActions()` and `rowPinning()`. */
  readonly drawn: unknown;
}

/** Name what only the actions column reads. */
export function warnMissingRowActions(use: RowActionsUse): void {
  const { options, renderRowActions, run, drawn } = use;
  if (run && drawn) return;
  const { rowActions, onAddRow, onDuplicateRow, onDeleteRow } = options;
  devWarn(() => [
    ...missingFeature({
      feature: "rowActions",
      entry: "/row-actions",
      uses: {
        rowActions,
        onAddRow,
        onDuplicateRow,
        onDeleteRow,
        renderRowActions: drawn ? undefined : renderRowActions,
      },
    }),
    ...missingFeature({
      feature: "rowPinning",
      entry: "/row-pinning",
      uses: { "pin actions": !drawn && options.rowPinningArmed },
    }),
  ]);
}

/** Name what only the search box reads. */
export function warnMissingSearch(uses: {
  readonly searchPlaceholder: unknown;
  readonly searchDebounceMs: unknown;
  readonly "defaults.search": unknown;
}): void {
  devWarn(() => missingFeature({ feature: "search", entry: "/search", uses }));
}

/** Name the columns a passed layout renames. */
export function warnUnappliedColumnNames(
  names: Readonly<Record<string, string>> | undefined
): void {
  devWarn(() =>
    missingFeature({
      feature: "columnLayout",
      entry: "/column-layout",
      uses: { "the names of a column layout": Object.keys(names ?? {}) },
    })
  );
}

/** Name the groups a source asks for. */
export function warnMissingGrouping(source: {
  readonly groupBy: readonly string[];
  readonly groups?: readonly unknown[];
}): void {
  devWarn(() =>
    missingFeature({
      feature: "grouping",
      entry: "/grouping",
      uses: {
        "source.groupBy": source.groupBy,
        "source.groups": source.groups,
      },
    })
  );
}

/** Name the adapter the application provides, for a table that never reads it. */
export function warnMissingUrlState(provided: boolean): void {
  devWarn(() =>
    missingFeature({
      feature: "urlState",
      entry: "/url-state",
      uses: { ADAPTTABLE_URL_ADAPTER: provided },
    })
  );
}
