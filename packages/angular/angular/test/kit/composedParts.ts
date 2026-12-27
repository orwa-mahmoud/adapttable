/**
 * The parts of a table that come as features and that most suites use without
 * being about them. Every table a test mounts composes them through the test
 * bed; a test about a table without one provides `ADAPTTABLE_FEATURES` itself.
 */
import {
  type AdaptTableFeature,
  provideAdaptTableFeatures,
} from "@adapttable/angular";
import type { EnvironmentProviders } from "@angular/core";
import { cards } from "kit-under-test/cards";
import { search } from "kit-under-test/search";

/** The features, drawn by the kit under test. */
export const COMPOSED_PARTS: readonly AdaptTableFeature[] = [cards(), search()];

/** The providers that compose them in every table of an injector. */
export function provideComposedParts(): EnvironmentProviders {
  return provideAdaptTableFeatures(...COMPOSED_PARTS);
}
