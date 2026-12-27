/**
 * The view in the address — `@adapttable/<kit>/url-state`.
 *
 * Page, sort, search, filters and grouping live in the table's store. This
 * feature brings the store that reads them from the address and writes them
 * there, so a table that never imports it carries no address code.
 */
import { coreUrlState, type UrlStateOptions } from "@adapttable/core/binding";
import type { ReactNode } from "react";

import type { FeatureProviderProps } from "./providers";
import { QueryStringScope } from "./queryStringView";
import type { StaticTableFeature } from "./tableFeature";

export type { UrlStateOptions } from "@adapttable/core/binding";

interface UrlStateFeature extends StaticTableFeature {
  readonly urlOptions: UrlStateOptions;
}

function AddressView({
  feature,
  children,
}: Readonly<FeatureProviderProps>): ReactNode {
  const { adapter, key } = (feature as UrlStateFeature).urlOptions;
  return (
    <QueryStringScope given={adapter} viewKey={key}>
      {children}
    </QueryStringScope>
  );
}

/**
 * Keep the table's view in the address: a link, a reload and the back button
 * show it again.
 *
 * ```tsx
 * import { urlState } from "@adapttable/mantine/url-state";
 *
 * <DataTable features={[urlState({ key: "orders" })]} … />
 * ```
 *
 * `key` tells tables that share an address apart. `adapter` connects a
 * router; without one the table uses the browser's own address.
 *
 * @public
 */
export function urlState(options: UrlStateOptions = {}): StaticTableFeature {
  const feature: UrlStateFeature = {
    ...coreUrlState(options),
    urlOptions: options,
    viewProvider: { Provider: AddressView },
  };
  return feature;
}
