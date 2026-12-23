/**
 * The query a table hands its host, as the parameters a server reads back.
 *
 * Written with the encoders the table writes its own link with, so a request
 * and a shared link name everything the same way.
 */
import type { TableQuery } from "../contracts/query";
import { serializeGroupAggregateOverrides } from "../grouping/groupAggregateUrlCodec";
import { joinListParam } from "../utils/listParam";
import { writeExtra, writeFilterTreeParam, writeSortLevels } from "./serialize";
import {
  PARAM_CURSOR,
  PARAM_GROUP_AGGREGATES,
  PARAM_GROUP_BY,
  PARAM_LIMIT,
  PARAM_PAGE,
  PARAM_SEARCH,
  PARAM_SORT_BY,
  PARAM_SORT_DIR,
} from "./urlParams";

/**
 * Write a table query as a query string, for the request a server answers.
 * `parseTableQuery` of `@adapttable/server` reads it back.
 *
 * What the query leaves out or holds empty is left out of the string. A
 * column's aggregate is one operation, so the last of several for one column
 * is the one written. `facets` and `expandedIds` have no parameter: send them
 * your own way when your endpoint answers them.
 *
 * ```ts
 * const response = await fetch(`/api/people?${serializeTableQuery(query)}`);
 * ```
 *
 * @param query - The query the table hands `getRows`, `queryFn` or
 *   `onQueryChange`.
 * @param options - `urlKey` puts every parameter behind `<urlKey>.`, as the
 *   table of that `urlKey` does in the page's own link.
 * @returns The query string, without a leading `?`.
 *
 * @public
 */
export function serializeTableQuery(
  query: Readonly<Partial<TableQuery>>,
  options: { readonly urlKey?: string } = {}
): string {
  const prefix = options.urlKey ? `${options.urlKey}.` : "";
  const params = new URLSearchParams();
  const set = (name: string, value: string | number | undefined) => {
    if (value !== undefined && value !== "") {
      params.set(prefix + name, String(value));
    }
  };
  set(PARAM_PAGE, query.page);
  set(PARAM_LIMIT, query.limit);
  set(PARAM_SEARCH, query.search);
  if (query.sortLevels?.length) {
    writeSortLevels(params, query.sortLevels, prefix);
  } else {
    set(PARAM_SORT_BY, query.sortBy);
    set(PARAM_SORT_DIR, query.sortDir);
  }
  writeExtra(params, query.filters ?? {}, prefix);
  writeFilterTreeParam(params, query.filterTree, prefix);
  set(PARAM_GROUP_BY, joinListParam(query.groupBy ?? []));
  set(
    PARAM_GROUP_AGGREGATES,
    serializeGroupAggregateOverrides(
      Object.fromEntries(
        (query.aggregates ?? []).map(({ key, fn }) => [key, fn])
      )
    )
  );
  set(PARAM_CURSOR, query.cursor);
  return params.toString();
}
