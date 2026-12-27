/** A feature that reads the table runtime, for tests whose probe does. */
import type { StaticTableFeature } from "../features/tableFeature";
import { TABLE_RUNTIME_RENDER } from "../features/tableRuntime";

export const readsRuntime: StaticTableFeature = {
  id: "reads-runtime",
  renders: [TABLE_RUNTIME_RENDER],
};
