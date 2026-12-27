import { it } from "vitest";

import { viewsTests } from "../../vue/test/kit/views";
import { DataTable } from "../src";
import { cards } from "../src/cards";
import { search } from "../src/search";

for (const test of viewsTests({
  search,
  cards,
  name: "bootstrap-vue-next",
  DataTable,
}))
  it(test.name, test.run);
