import { it } from "vitest";

import { viewsTests } from "../../vue/test/kit/views";
import { DataTable } from "../src";
import { cards } from "../src/cards";

for (const test of viewsTests({ cards, name: "element-plus", DataTable }))
  it(test.name, test.run);
