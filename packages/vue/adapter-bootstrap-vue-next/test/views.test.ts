import { it } from "vitest";

import { viewsTests } from "../../vue/test/kit/views";
import { DataTable } from "../src";
import { cards } from "../src/cards";

for (const test of viewsTests({ cards, name: "bootstrap-vue-next", DataTable }))
  it(test.name, test.run);
