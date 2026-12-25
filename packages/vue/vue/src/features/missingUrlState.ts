/** What a table without `urlState()` was given for its address. */
import { missingFeature } from "@adapttable/core/binding";

import type { Attrs } from "../attrs";

/**
 * The notice for the address options a table does not take as props: they
 * reach its root element as attributes.
 *
 * @param attrs - The attributes the host's props left over.
 * @param features - The composed features.
 */
export function missingUrlState(
  attrs: Attrs,
  features: readonly { readonly id: string }[]
): readonly string[] {
  if (features.some((feature) => feature.id === "url-state")) return [];
  const sync = attrs.urlSync ?? attrs["url-sync"];
  return missingFeature({
    feature: "urlState",
    entry: "/url-state",
    uses: {
      urlKey: attrs.urlKey ?? attrs["url-key"],
      urlAdapter: attrs.urlAdapter ?? attrs["url-adapter"],
      // An attribute without a value is one switched on.
      urlSync: sync === true || sync === "",
    },
  });
}
