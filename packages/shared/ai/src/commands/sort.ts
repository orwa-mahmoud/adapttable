/** `view.setSortLevels`. */
import type { SortLevel } from "@adapttable/core";

import { fold } from "../fold";
import { columnIds, withEnum } from "../liveSchemas";
import type { AgentObservation, CapabilityGuide } from "../types";
import { asRecord } from "./argNames";
import { columnNames, findColumn } from "./columnLookup";
import { ApplyError, assertApply, type TableCommand } from "./command";
import { objectSchema, okWith, SORT_LEVEL } from "./schema";

/**
 * The direction a caller asked for, in the two words the schema takes.
 *
 * Case and surrounding space never distinguish one direction from the other,
 * and `DESC` is not a different sort from `desc` — so folding them here means
 * the reader sees their sort rather than "$.dir must be one of". A word that
 * is neither still travels on and is refused by the schema, which names both.
 */
function normalizeDir(value: string): string {
  const wanted = fold(value);
  if (wanted === "descending" || wanted === "highest") return "desc";
  if (wanted === "ascending" || wanted === "lowest") return "asc";
  if (wanted === "desc" || wanted === "asc") return wanted;
  return value;
}

/** The names a caller gives a sorted column, and its direction. */
const KEY_NAMES = ["key", "column", "field", "id", "sortBy"];
const DIR_NAMES = ["dir", "direction", "order", "sortDir"];

/**
 * Take the value given under one of `names` off the record. A null beside a
 * value is an optional argument the caller left out.
 */
function takeNamed(
  record: Record<string, unknown>,
  names: readonly string[]
): unknown {
  const given = names.filter((name) => name in record);
  const taken = given.find((name) => record[name] !== null) ?? given[0];
  const value = taken === undefined ? undefined : record[taken];
  for (const name of given) {
    if (name === taken || record[name] === null) delete record[name];
  }
  return value;
}

/** One level as the schema names it: a bare string is a column. */
function normalizeLevel(value: unknown): unknown {
  if (typeof value === "string") return { key: value };
  const record = asRecord(value);
  if (!record) return value;
  const level = { ...record };
  const key = takeNamed(level, KEY_NAMES);
  const dir = takeNamed(level, DIR_NAMES);
  // The field the guide asks for gets the same reading as its near-misses: a
  // direction spelled `DESC` was the only one it could have been.
  return {
    ...level,
    ...(key === undefined ? {} : { key }),
    ...(dir == null
      ? {}
      : { dir: typeof dir === "string" ? normalizeDir(dir) : dir }),
  };
}

/** The levels a caller wrote as one column and a direction, or none for no column. */
function levelsFromPair(record: Record<string, unknown>): unknown {
  const key = takeNamed(record, KEY_NAMES);
  const dir = takeNamed(record, DIR_NAMES);
  return key === null || key === "" ? [] : [{ key, dir }];
}

function normalizeSortArgs(
  given: Record<string, unknown>
): Record<string, unknown> {
  // A `sort` bag is the call's own arguments, one level down.
  const { sort, ...rest } = given;
  const bag = asRecord(sort);
  const record: Record<string, unknown> = bag ? { ...bag, ...rest } : given;
  if (!("levels" in record)) {
    const name = ["sortLevels", "sort"].find((alias) => alias in record);
    if (name) {
      record.levels = record[name];
      delete record[name];
    } else if (KEY_NAMES.some((key) => key in record)) {
      record.levels = levelsFromPair(record);
    } else {
      return record;
    }
  }
  const asked = record.levels ?? [];
  record.levels = (Array.isArray(asked) ? asked : [asked]).map(normalizeLevel);
  return record;
}

/**
 * Why this table will not sort by that column, or `undefined`.
 *
 * `sortable` is published per column, and a reader's own sort control is
 * disabled for a column without it. An agent reading that contract and sorting
 * anyway would be doing something the person in front of the table cannot.
 */
function sortRefusal(
  observation: AgentObservation,
  sortKey: string
): string | undefined {
  // A table that published no columns has said nothing about sorting, and an
  // absence is not a restriction: the host wiring `setSortLevels` is the permission.
  // Where columns exist, they are the contract and the rules below apply.
  if (observation.columns.length === 0) return undefined;
  const column = findColumn(observation.columns, sortKey);
  if (!column) {
    const offered = columnNames(observation.columns);
    return `unknown column "${sortKey}"; this table offers ${offered}`;
  }
  if (column.sortable) return undefined;
  const sortable = observation.columns
    .filter((entry) => entry.sortable)
    .map((entry) => entry.id);
  return sortable.length > 0
    ? `column "${sortKey}" is not sortable; this table sorts by ${sortable.join(", ")}`
    : `column "${sortKey}" is not sortable, and no column on this table is`;
}

/** The levels asked for, in the table's own spelling, each column once. */
function landedLevels(
  observation: AgentObservation,
  asked: readonly { readonly key: string; readonly dir?: SortLevel["dir"] }[]
): SortLevel[] {
  const landed = new Map<string, SortLevel>();
  for (const { key: name, dir = "asc" } of asked) {
    const refused = sortRefusal(observation, name);
    if (refused) throw new ApplyError("apply-failed", refused);
    // The host sorts by a column it recognises, and the answer names the sort
    // that landed rather than the one requested.
    const key = findColumn(observation.columns, name)?.id ?? name;
    if (!landed.has(key)) landed.set(key, { key, dir });
  }
  return [...landed.values()];
}

/** Offer the columns this table sorts by where a level names one. */
function describeSortableColumns(
  guide: CapabilityGuide,
  observation: AgentObservation
): CapabilityGuide {
  const levels = guide.input?.properties?.levels;
  const items = withEnum(
    levels?.items,
    "key",
    columnIds(observation.columns, (column) => column.sortable !== false)
  );
  if (!guide.input || !levels || !items) return guide;
  return {
    ...guide,
    input: {
      ...guide.input,
      properties: { ...guide.input.properties, levels: { ...levels, items } },
    },
  };
}

/**
 * Change or clear the sort, and say which sort landed.
 *
 * Answered with what was applied for the same reason the filter is: a bare
 * `ok` leaves a caller unable to tell its own request from a guess, so it
 * asks again.
 */
export const setSortLevelsCommand: TableCommand<"view.setSortLevels"> = {
  key: "view.setSortLevels",
  summary: "Change or clear the sort.",
  guide:
    "Sort by one or more columns. Pass `levels`, a list with the first sort " +
    "column first; each level is a column id as `key` and a `dir` of " +
    '"asc" or "desc". The list replaces the whole sort, and an empty list ' +
    "clears it. The result carries the sort that was applied, so there is no " +
    "need to send it again to check.",
  input: objectSchema({ levels: { type: "array", items: SORT_LEVEL } }, [
    "levels",
  ]),
  output: okWith({ sortLevels: { type: "array", items: SORT_LEVEL } }),
  kind: "view",
  staging: "unsupported",
  partial: "unsupported",
  idempotent: true,
  isEnabled: (observation) => observation.hasSort,
  normalize: normalizeSortArgs,
  describe: describeSortableColumns,
  apply: ({ context: { apply, observation }, body }) => {
    const levels = landedLevels(
      observation,
      body.levels as Parameters<typeof landedLevels>[1]
    );
    assertApply(apply, "setSortLevels");
    apply.setSortLevels(levels);
    return {
      ok: true,
      revision: observation.viewRevision + 1,
      sortLevels: levels,
    };
  },
};
