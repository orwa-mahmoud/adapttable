import { it } from "vitest";

import { viewsTests } from "../../vue/test/kit/views";
import { DataTable } from "../src";

for (const test of viewsTests({ name: "bootstrap-vue-next", DataTable }))
  it(test.name, test.run);
