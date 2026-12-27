import {
  type AdaptTableFeature,
  FEATURE_IMPLEMENTATIONS,
  injectTableUrlStateFor,
  type MaybeSignalOptional,
  urlAdapterFor,
} from "@adapttable/angular";
import type { UrlStateAdapter } from "@adapttable/core";
import { coreFeature } from "@adapttable/core/binding";

import { withFeatureCode } from "../featureCode";

/**
 * Options for {@link urlState}.
 *
 * @public
 */
export interface UrlStateFeatureOptions {
  /**
   * The namespace of this table's parameters (`left.q`, `right.page`), so
   * several tables share one address. A signal switches to the state the
   * selected namespace holds. Left out, the names stand bare.
   */
  readonly key?: MaybeSignalOptional<string>;
  /**
   * The adapter to read and write, or a signal of one. Defaults to
   * `ADAPTTABLE_URL_ADAPTER`, then the browser's own address; a server render
   * reads the request's.
   */
  readonly adapter?: MaybeSignalOptional<UrlStateAdapter>;
}

/** A feature that keeps the view in a query string, for the table to capture. */
export function withViewState(feature: AdaptTableFeature): AdaptTableFeature {
  return withFeatureCode(
    feature,
    FEATURE_IMPLEMENTATIONS.viewState,
    injectTableUrlStateFor
  );
}

/**
 * Keep the table's view in the address: search, sort, filters, page, and what
 * the density chooser, find, views and row pins hold. A link or a reload shows
 * it again. Without it a table keeps its view in memory.
 *
 * ```ts
 * import { urlState } from "@adapttable/angular-unstyled/url-state";
 *
 * readonly features = [urlState({ key: "orders" })];
 * ```
 *
 * @param options - See {@link UrlStateFeatureOptions}.
 * @returns The feature.
 *
 * @public
 */
export function urlState(
  options: UrlStateFeatureOptions = {}
): AdaptTableFeature {
  return withFeatureCode(
    withViewState(coreFeature("url-state", { urlState: options })),
    FEATURE_IMPLEMENTATIONS.urlAdapter,
    urlAdapterFor
  );
}
