/**
 * How the built-in features file their code. It adds nothing of its own, where
 * the public `withFeatureImplementation` also brings what runs an
 * implementation written from scratch: a table of built-in features never
 * loads that.
 */
import type { FeatureStateKey } from "@adapttable/core/binding";

/** The parts of a feature that filing code reads. */
export interface CodeCarrier {
  readonly id?: string;
  readonly implementations?: Readonly<Record<string, unknown>>;
}

/** The feature with `code` filed under `key`. */
export function withFeatureCode<TFeature extends CodeCarrier, T>(
  feature: TFeature,
  key: FeatureStateKey<T>,
  code: T
): TFeature {
  return {
    ...feature,
    implementations: { ...feature.implementations, [key.id]: code },
  };
}
