/** The table's view kept in the address, so a link or a reload shows it again. */
import type { UrlStateAdapter } from "@adapttable/core";
import { coreFeature, resolveUrlAdapter } from "@adapttable/core/binding";

import type { TableParts } from "../shell/tableParts";
import type { MaybeRefOrGetterOptional } from "../store";
import { createUrlViewStores } from "../url/movableViewStores";
import type { StaticTableFeature } from "./tableFeature";

/**
 * Where a table keeps its view in the address. Each option may be a ref or a
 * getter.
 *
 * @public
 */
export interface UrlStateFeatureOptions {
  /**
   * The namespace of this table's parameters (`left.q`, `right.page`), so
   * several tables share one address. Left out, the names stand bare.
   */
  readonly key?: MaybeRefOrGetterOptional<string>;
  /** The adapter to read and write; the browser's own address when absent. */
  readonly adapter?: MaybeRefOrGetterOptional<UrlStateAdapter>;
}

/** The adapter a table writes to; its own memory where there is no address. */
export function tableAddress(
  adapter: UrlStateAdapter | undefined,
  memory: UrlStateAdapter
): UrlStateAdapter {
  return resolveUrlAdapter(adapter, true, memory);
}

/**
 * Keep the view in the address: page, page size, search, sort, filters and
 * grouping, and what the composed features add to it. Without it the view
 * lives in memory.
 *
 * @param options - The namespace and the adapter.
 *
 * @public
 */
export function urlState(
  options: UrlStateFeatureOptions = {}
): StaticTableFeature {
  return {
    ...coreFeature("url-state"),
    apply: () => ({
      urlKey: options.key,
      urlAdapter: options.adapter,
      ...({
        viewStores: createUrlViewStores,
        tableAddress,
      } satisfies TableParts),
    }),
  };
}
