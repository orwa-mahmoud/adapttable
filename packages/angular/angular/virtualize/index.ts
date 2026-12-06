/**
 * Row windowing — `@adapttable/angular/virtualize`.
 *
 * Its own entry so a feature imported from `@adapttable/angular/features`
 * does not download the row window.
 *
 * @packageDocumentation
 */
export type {
  AdaptTableFeature,
  FeatureMountContext,
  FeatureState,
  KeyedVirtualizationOptions,
  SlotComponent,
  TableVirtualizationOptions,
  VirtualizeOptions,
} from "../src/virtualizePublic";
export {
  injectKeyedVirtualization,
  injectKeyedVirtualizer,
  injectTableVirtualization,
  injectTableVirtualizer,
  virtualize,
} from "../src/virtualizePublic";
