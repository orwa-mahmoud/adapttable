import { extendFeature, type FeatureRender } from "../features/providers";
import type { StaticTableFeature } from "../features/tableFeature";

/**
 * One of the binding's features with what a kit draws for it. The feature's
 * own live renders stay, and the kit's follow them.
 *
 * @typeParam TArgs - What the feature takes.
 * @param core - The binding's feature, from `@adapttable/react/features`.
 * @param draws - The kit's controls, each in its slot.
 * @returns The kit's feature, taking the same arguments.
 *
 * @public
 */
/* @__NO_SIDE_EFFECTS__ */
export function createAdapterFeature<TArgs extends unknown[]>(
  core: (...args: TArgs) => StaticTableFeature,
  ...draws: readonly FeatureRender<never>[]
): (...args: TArgs) => StaticTableFeature {
  return (...args) => extendFeature(core(...args), draws);
}
