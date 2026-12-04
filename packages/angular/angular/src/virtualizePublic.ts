/**
 * Row windowing — `@adapttable/angular/virtualize`.
 *
 * Its own entry so a feature imported from `@adapttable/angular/features`
 * does not download the row window.
 *
 * @packageDocumentation
 */
export type { AdaptTableFeature, SlotComponent } from "./featureHost";
export type { FeatureMountContext } from "./featureLifecycle";
export { virtualize, type VirtualizeOptions } from "./features/virtualize";
export type { FeatureState } from "./featureState";
export {
  injectKeyedVirtualization,
  injectKeyedVirtualizer,
  injectTableVirtualization,
  injectTableVirtualizer,
  type KeyedVirtualizationOptions,
  type TableVirtualizationOptions,
} from "./virtual/tableVirtualization";
