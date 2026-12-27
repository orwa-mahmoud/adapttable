/**
 * The scale page, written once for React, Vue and Angular: the synthetic
 * people it windows, the server tier's rows derived from their index, the
 * URL knobs a visitor or the benchmark sets, and the columns. A framework
 * adds its person cell (name over email), its table and its window.
 */
import {
  applyRowPatches,
  type ColumnMetadata,
  updateRow,
} from "@adapttable/core";
import { type WindowBinding, windowByDefault } from "@adapttable/core/binding";

/** One row of the scale dataset. */
export interface BigPerson {
  readonly id: number;
  readonly name: string;
  readonly email: string;
  readonly role: string;
  readonly status: string;
  readonly budget: number;
}

const FIRST = [
  "Amara",
  "Diego",
  "Priya",
  "Sefa",
  "Lena",
  "Marcus",
  "Yuki",
  "Fatima",
  "Tomas",
  "Chioma",
  "Henrik",
  "Sofia",
  "Omar",
  "Grace",
  "Noah",
  "Aisha",
  "Lucas",
  "Mira",
  "Daniel",
  "Elena",
  "Kwame",
  "Bella",
  "Rohan",
  "Hannah",
];
const LAST = [
  "Okafor",
  "Marchetti",
  "Nair",
  "Demir",
  "Hoffmann",
  "Bell",
  "Tanaka",
  "Al-Sayed",
  "Novak",
  "Eze",
  "Larsson",
  "Reyes",
  "Haddad",
  "Liu",
  "Schmidt",
];
const ROLES = [
  "Staff Engineer",
  "Product Designer",
  "Eng Manager",
  "Frontend Engineer",
  "Data Scientist",
  "Backend Engineer",
  "DevOps Engineer",
  "QA Engineer",
];
const STATUSES = ["Active", "Paid", "Open", "Blocked", "Archived"];

/** How many rows the page holds unless `?rows=` says otherwise. */
export const SCALE_DEFAULT_ROWS = 50_000;

/** How many rows one server slice or frontend window starts with. */
export const SCALE_SLICE = 500;

/** Replacement for the first budget in the interactive scale benchmark. */
export const SCALE_UPDATED_BUDGET = 12_345;

/** Children per parent in the `?tree=1` benchmark shape. */
export const SCALE_TREE_FANOUT = 10;

/** A seeded generator: the same sequence on every load, no `Math.random`. */
function seeded(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state * 1103515245 + 12345) & 0x7fffffff;
    return state / 0x7fffffff;
  };
}

/** One person from a generator's next draws. */
function drawPerson(index: number, rnd: () => number): BigPerson {
  const first = FIRST[Math.trunc(rnd() * FIRST.length)] ?? "";
  const last = LAST[Math.trunc(rnd() * LAST.length)] ?? "";
  const handle = `${first}.${last}`.toLowerCase().replaceAll(/[^a-z.]/g, "");
  return {
    id: index + 1,
    name: `${first} ${last}`,
    email: `${handle}${String(index)}@northwind.io`,
    role: ROLES[Math.trunc(rnd() * ROLES.length)] ?? "",
    status: STATUSES[Math.trunc(rnd() * STATUSES.length)] ?? "",
    budget: 40000 + Math.trunc(rnd() * 180000),
  };
}

/**
 * The whole dataset in memory, the same on every load.
 *
 * @param count - How many people.
 * @returns The people, ids from 1.
 */
export function makeBigList(count: number): BigPerson[] {
  const rnd = seeded(1337);
  return Array.from({ length: count }, (_, index) => drawPerson(index, rnd));
}

/**
 * One row of a dataset too big to hold, derived from its index: a page
 * costs a page, and the reported total is honest.
 *
 * @param index - The row's position, from 0.
 * @returns That row.
 */
export function serverRow(index: number): BigPerson {
  return drawPerson(index, seeded((index + 1) * 2654435761));
}

/**
 * The rows a server slice answers with.
 *
 * @param from - The first row's position.
 * @param limit - How many rows were asked for.
 * @param total - How many rows the server holds.
 * @returns The slice.
 */
export function serverSlice(
  from: number,
  limit: number,
  total: number
): BigPerson[] {
  return Array.from(
    { length: Math.max(0, Math.min(limit, total - from)) },
    (_, offset) => serverRow(from + offset)
  );
}

/** A row height that varies, for the `?rowHeight=1` benchmark. */
export function variableRowHeight(row: BigPerson): number {
  return 40 + (row.id % 4) * 12;
}

/**
 * The row height the scale page declares: varying for `?rowHeight=1`, fixed
 * for `?fixedRowHeight=N`, otherwise none.
 */
export function scaleRowHeight(
  params: Pick<ScaleParams, "variableHeight" | "fixedRowHeight">
): ((row: BigPerson) => number) | number | undefined {
  return params.variableHeight ? variableRowHeight : params.fixedRowHeight;
}

/** The scroll box a visitor sees when the URL bounds none. */
export const SCALE_DEFAULT_MAX_HEIGHT = 480;

/** The page's URL knobs; every default is the page a visitor sees. */
export interface ScaleParams {
  /** `?rows=N`: how many people. */
  readonly total: number;
  /**
   * `?virtualize=0` turns windowing off. `?virtualize=auto` leaves the choice
   * to the table. Read for a binding, `?virtualize=0` composes the opt-out
   * only at a row count that binding would window by itself; below it the page
   * composes nothing, the table a host writes without the feature.
   */
  readonly virtual: boolean | undefined;
  /** `?virtualizeColumns=1` windows the columns too. */
  readonly virtualCols: boolean;
  /** `?all=1` loads the whole list up front. */
  readonly all: boolean;
  /** `?cols=N` pads the table out to N columns. */
  readonly cols: number;
  /** `?tier=server` answers from a paged server instead of memory. */
  readonly server: boolean;
  /** `?edit=1` makes Budget editable. */
  readonly edit: boolean;
  /** `?patch=N` applies N row patches after mount. */
  readonly patches: number;
  /** `?incremental=1` keeps the patch log for the incremental engine. */
  readonly incremental: boolean;
  /** `?tree=1` reads the list as a hierarchy. */
  readonly tree: boolean;
  /** `?rowHeight=1` varies the row height. */
  readonly variableHeight: boolean;
  /** Fixed declared height for the scale comparison. */
  readonly fixedRowHeight?: number;
  /** Bounds the scroll surface for the scale comparison. */
  readonly maxHeight?: number;
  /** Overrides the number of extra mounted rows. */
  readonly overscan?: number;
  /** Exposes the single-row update action on a nonpaged table. */
  readonly benchControls: boolean;
  /** `?paged=1` pages the rows instead of one infinite list. */
  readonly paged: boolean;
  /** `?pageSize=N` pages the rows N to a page. */
  readonly pageSize?: number;
  /** `?nav=1` composes keyboard navigation and table Find. */
  readonly nav: boolean;
}

/** Whether `binding` would window `rows` by itself on either layout. */
function windowsByItself(binding: WindowBinding, rows: number): boolean {
  return (["desktop", "mobile"] as const).some((layout) =>
    windowByDefault({ binding, layout, rowCount: rows })
  );
}

/**
 * The knobs the current URL sets.
 *
 * @param binding - The binding drawing the page. With it, `?virtualize=0`
 *   composes the opt-out only where that binding would window by itself.
 * @returns The page's knobs, defaults where the URL names none.
 */
export function scaleParams(binding?: WindowBinding): ScaleParams {
  const search = typeof window === "undefined" ? "" : window.location.search;
  const params = new URLSearchParams(search);
  const count = (key: string) => {
    const value = Number(params.get(key));
    return Number.isInteger(value) && value > 0 ? value : 0;
  };
  const overscan = Number(params.get("overscan"));
  const total = count("rows") || SCALE_DEFAULT_ROWS;
  const off = params.get("virtualize") === "0";
  return {
    total,
    virtual:
      params.get("virtualize") === "auto" ||
      (off && binding !== undefined && !windowsByItself(binding, total))
        ? undefined
        : !off,
    virtualCols: params.get("virtualizeColumns") === "1",
    all: params.get("all") === "1",
    cols: count("cols"),
    server: params.get("tier") === "server",
    edit: params.get("edit") === "1",
    patches: count("patch"),
    incremental: params.get("incremental") === "1",
    tree: params.get("tree") === "1",
    variableHeight: params.get("rowHeight") === "1",
    fixedRowHeight: count("fixedRowHeight") || undefined,
    maxHeight: count("maxHeight") || undefined,
    overscan:
      params.has("overscan") && Number.isSafeInteger(overscan) && overscan >= 0
        ? overscan
        : undefined,
    benchControls: params.get("benchControls") === "1",
    paged: params.get("paged") === "1" || count("pageSize") > 0,
    pageSize: count("pageSize") || undefined,
    nav: params.get("nav") === "1",
  };
}

/** How many rows a page of the scale table shows unless `?pageSize=` says. */
export const SCALE_PAGE_SIZE = 25;

/**
 * How many rows the scale page mounts. A page shows `pageSize`, 25 without
 * one; `all` shows the set.
 */
export function scaleRowLimit(
  params: Pick<ScaleParams, "paged" | "pageSize" | "all" | "total">
): number {
  if (params.paged) return params.pageSize ?? SCALE_PAGE_SIZE;
  if (params.all) return params.total;
  return SCALE_SLICE;
}

const money = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
});

/** A scale column, in the shape every binding's column type accepts. */
export type ScaleColumn = Omit<
  ColumnMetadata<BigPerson>,
  "header" | "filter" | "editor" | "formatAggregate" | "accessor"
> & {
  readonly header: string;
  /** The built-in editor a cell opens, where the column is editable. */
  readonly editor?: "number";
  /** What the cell reads: text, which every binding draws. */
  readonly accessor?: (row: BigPerson) => string;
};

/**
 * The columns every framework draws; the Person column's cell, name over
 * email, is each framework's own.
 */
export const SCALE_COLUMNS: readonly ScaleColumn[] = [
  {
    key: "name",
    header: "Person",
    sortable: true,
    sortValue: (row) => row.name,
    accessor: (row) => row.name,
  },
  { key: "role", header: "Role", accessor: (row) => row.role },
  { key: "status", header: "Status", accessor: (row) => row.status },
  {
    key: "budget",
    header: "Budget",
    align: "end",
    sortable: true,
    sortValue: (row) => row.budget,
    accessor: (row) => money.format(row.budget),
  },
];

/**
 * Synthetic columns that pad the set out to `cols` for the wide-table
 * benchmark, each reading a rotating field; none when the set is already
 * that wide.
 *
 * @param present - How many columns there are already.
 * @param cols - How many the page asks for.
 * @returns The extra columns.
 */
export function paddingColumns(present: number, cols: number): ScaleColumn[] {
  return Array.from({ length: Math.max(0, cols - present) }, (_, offset) => {
    const index = present + offset;
    return {
      key: `synthetic${String(index)}`,
      header: `Col ${String(index)}`,
      accessor: (row: BigPerson) => (index % 2 === 0 ? row.role : row.status),
      width: 120,
    };
  });
}

/**
 * The scale page's columns: the shared set, padded out to `cols`. With
 * `edit`, Budget opens a number editor.
 *
 * @param cols - How many columns the page asks for; zero keeps the shared set.
 * @param edit - Whether Budget is editable.
 * @returns The columns.
 */
export function scaleColumnSet(cols: number, edit: boolean): ScaleColumn[] {
  const base = SCALE_COLUMNS.map((column): ScaleColumn =>
    edit && column.key === "budget"
      ? {
          ...column,
          editable: true,
          editor: "number",
          editValue: (row) => String(row.budget),
        }
      : column
  );
  return [...base, ...paddingColumns(base.length, cols)];
}

/**
 * Whether the page shows the buttons the benchmark presses: one that updates
 * the first row and one that turns cell editing on. A paged table and
 * `?benchControls=1` show them.
 */
export function scaleShowsControls(
  params: Pick<ScaleParams, "benchControls" | "pageSize">
): boolean {
  return params.benchControls || params.pageSize !== undefined;
}

/** The label of the button that updates the first row's budget. */
export const SCALE_UPDATE_LABEL = "Update first row";

/** The label of the button that turns cell editing on. */
export const SCALE_EDITING_LABEL = "Enable cell editing";

/**
 * The rows after one row's budget changed, as a patch the table can apply
 * without reading the rest.
 *
 * @param rows - The rows before the change.
 * @param row - The row that changed.
 * @param budget - Its new budget.
 * @returns The rows after it.
 */
export function withScaleBudget(
  rows: readonly BigPerson[],
  row: BigPerson,
  budget: number
): readonly BigPerson[] {
  return applyRowPatches(
    rows,
    [updateRow<BigPerson>(scaleRowKey(row), { budget })],
    scaleRowKey
  );
}

/** The search box's placeholder for `total` rows. */
export function scalePlaceholder(total: number): string {
  return `Filter ${total.toLocaleString("en-US")} rows…`;
}

/** A scale row's key. */
export const scaleRowKey = (row: BigPerson): string => String(row.id);
