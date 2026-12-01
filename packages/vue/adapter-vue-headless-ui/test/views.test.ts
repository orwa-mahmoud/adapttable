import { it } from "vitest";

import { viewsTests } from "../../vue/test/kit/views";
import { DataTable } from "../src";

for (const test of viewsTests({ name: "vue-headless-ui", DataTable }))
  it(test.name, test.run);
