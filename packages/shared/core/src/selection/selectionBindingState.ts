/**
 * Shared state shapes a framework binding returns from its hooks. Each
 * binding adapts core's stores to its reactivity and hands back these
 * shapes, so a kit reads the same fields in every framework.
 */
import type { QueryFilterGroup } from "../contracts/query";
import {
  type FilterTreeSnapshot,
  filterTreeSnapshot,
} from "../filters/filterTreeSnapshot";
import { byCodeUnit, stableKey } from "../utils/stableKey";
import type { HeaderSelectionState } from "./selectionState";

/**
 * The selection a host publishes for the runtime view.
 *
 * `selectedIds` is the host's set. This contribution does not copy it.
 *
 * @public
 */
export interface SelectionContribution {
  /** The set of selected row ids. */
  readonly selectedIds: ReadonlySet<string>;
  /** Whether the selection covers every row matching the current query. */
  readonly allMatching?: boolean;
  /** Observed source reachability; this flag grants no row or operation access. */
  readonly acrossPages?: boolean;
  /** Replace the selection with the given ids, or clear it when omitted. */
  readonly replace: (ids: readonly string[] | undefined) => void;
}

/**
 * The host selection the runtime projects, or nothing when selection is omitted.
 *
 * Optional scope flags that the host left unset stay off the object. The
 * returned set and `replace` are the host's own.
 */
export function selectionContributionOf(
  selection: SelectionContribution | null | undefined
): SelectionContribution | undefined {
  if (!selection) return undefined;
  return {
    selectedIds: selection.selectedIds,
    ...(selection.allMatching === undefined
      ? {}
      : { allMatching: selection.allMatching }),
    ...(selection.acrossPages === undefined
      ? {}
      : { acrossPages: selection.acrossPages }),
    replace: selection.replace,
  };
}

/**
 * Selection state + actions returned by `useSelection`.
 *
 * @public
 */
export interface SelectionState {
  /** The set of selected ids. */
  selectedIds: ReadonlySet<string>;
  /** Number of selected ids. */
  selectedCount: number;
  /** Tri-state for the visible rows (`all` / `some` / `none`). */
  headerState: HeaderSelectionState;
  /** Whether a specific id is selected. */
  isSelected: (id: string) => boolean;
  /** Toggle a single id. */
  toggle: (id: string) => void;
  /**
   * Toggle all leaf ids in a group (select missing, or deselect when all
   * selected) — one commit so memoized rows see a single selection change.
   */
  toggleGroupLeaves: (leafIds: readonly string[]) => void;
  /** Toggle every visible id (select all, or clear all if already full). */
  toggleAll: () => void;
  /** Clear the entire selection. */
  clear: () => void;
  /** Replace the selection with the given ids, or clear it when omitted. */
  replace: (ids: readonly string[] | undefined) => void;
  /** The visible ids, in row order. */
  visibleIds: string[];
  /** True when the user chose "select all matching" across every page. */
  allMatching: boolean;
  /** Extend the selection to every matching row (across all pages). */
  selectAllMatching: () => void;
  /** Whether the source can answer for rows beyond the ones on screen. */
  acrossPages: boolean;
}

/** A stable number per object or function operand, read by identity only. */
const objectIds = /* @__PURE__ */ new WeakMap<object, number>();
/** Symbols that cannot key a weak map in every runtime keep a plain map. */
const symbolIds = /* @__PURE__ */ new Map<symbol, number>();
let nextOpaqueId = 0;

function identityToken<T>(
  ids: {
    get(value: T): number | undefined;
    set(value: T, id: number): unknown;
  },
  value: T
): string {
  const id = ids.get(value) ?? nextOpaqueId++;
  ids.set(value, id);
  return `#${id}`;
}

/** Which objects are read by what they hold, by their exact prototype. */
function contentKind(value: object): "array" | "object" | undefined {
  const prototype: unknown = Object.getPrototypeOf(value);
  if (Array.isArray(value))
    return prototype === Array.prototype ? "array" : undefined;
  return prototype === null || prototype === Object.prototype
    ? "object"
    : undefined;
}

/**
 * A date by its time, and an array or a plain object by its own properties, so
 * one a host builds again on each render is the same operand. Nothing for any
 * other object. No getter is run: an object that has one counts by identity.
 */
function contentToken(
  value: object,
  holders: readonly object[]
): string | undefined {
  try {
    if (Object.getPrototypeOf(value) === Date.prototype)
      return `date:${String(Date.prototype.getTime.call(value))}`;
    const kind = contentKind(value);
    if (!kind || holders.includes(value)) return undefined;
    const within = [...holders, value];
    const properties: [string, string][] = [];
    for (const key of Reflect.ownKeys(value)) {
      const property = Object.getOwnPropertyDescriptor(value, key);
      if (typeof key === "symbol" || !property || !("value" in property))
        return undefined;
      properties.push([key, operandToken(property.value, within)]);
    }
    properties.sort(([a], [b]) => byCodeUnit(a, b));
    return `${kind}:${JSON.stringify(properties)}`;
  } catch {
    // A proxy may reject inspection. Its identity is still a valid operand.
    return undefined;
  }
}

/**
 * An operand as text: a plain value by its type and value, a date, an array or
 * a plain object by its content, any other by identity.
 *
 * @param holders - The objects this value is read inside of.
 */
function operandToken(value: unknown, holders: readonly object[] = []): string {
  if (typeof value === "symbol") return identityToken(symbolIds, value);
  if (typeof value === "function") return identityToken(objectIds, value);
  if (typeof value === "object" && value !== null)
    return contentToken(value, holders) ?? identityToken(objectIds, value);
  return `${typeof value}:${Object.is(value, -0) ? "-0" : String(value)}`;
}

function snapshotKey(snapshot: FilterTreeSnapshot): unknown[] {
  return [
    snapshot.combinator,
    ...snapshot.conditions.map((node) =>
      node.kind === "group"
        ? snapshotKey(node.group)
        : [
            node.key,
            node.op,
            node.operand.kind === "array"
              ? node.operand.values.map((item) => operandToken(item))
              : operandToken(node.operand.value),
          ]
    ),
  ];
}

/**
 * The identity of a table's result set for selection: the search, the
 * filter values, the advanced filter tree and the grouping. A selection is
 * kept across page, sort and page-size changes and cleared when this
 * changes, because a different result set can hide a selected row. A table
 * that scrolls back to its top when its filters change reads them this way too.
 *
 * The filter tree is read through its snapshot: an equivalent tree gives the
 * same key. A date counts by its time, and an array or a plain object by what
 * it holds, so a host may build them on each render. Any other operand (a class
 * instance, a function, an object with a getter) counts by identity.
 *
 * @param source - The table's current query.
 * @returns A string that changes exactly when the result set does.
 *
 * @public
 */
export function selectionResetKey(source: {
  readonly search: string;
  readonly extra: unknown;
  readonly filterTree?: QueryFilterGroup;
  readonly groupBy?: unknown;
}): string {
  const tree = source.filterTree
    ? JSON.stringify(snapshotKey(filterTreeSnapshot(source.filterTree)))
    : "";
  return `${stableKey([source.search, source.extra, source.groupBy])}|${tree}`;
}
