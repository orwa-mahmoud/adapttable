import { it } from "vitest";

import { serverPaginationTests } from "../../react/test/kit/suites/serverPagination";
import { kit } from "./data-table.test-utils";

for (const test of serverPaginationTests(kit)) it(test.name, test.run);
