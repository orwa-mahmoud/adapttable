import { it } from "vitest";

import { rowRedrawTests } from "../../vue/test/kit/rowRedraws";
import { DataTable } from "../src";

for (const test of rowRedrawTests({ DataTable })) it(test.name, test.run);
