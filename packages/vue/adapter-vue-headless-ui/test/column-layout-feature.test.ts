import { it } from "vitest";

import { columnLayoutFeatureTests } from "../../vue/test/kit/columnLayoutFeature";
import { DataTable } from "../src";
import { columnLayout } from "../src/column-layout";

for (const test of columnLayoutFeatureTests({ DataTable, columnLayout }))
  it(test.name, test.run);
