// @vitest-environment jsdom
import "@angular/compiler";

import { AdaptFilterHeaderRow } from "@adapttable/spartan/header-filters";
import { standardFeatures } from "@adapttable/spartan/preset";
import {
  provideServerRendering,
  renderApplication,
} from "@angular/platform-server";
import { it } from "vitest";

import { serverSourceHydrationTests } from "../../angular/test/kit/suites/serverSourceHydration";
import { AdaptDataTable } from "./dataTable";

for (const test of serverSourceHydrationTests({
  name: "Spartan",
  Table: AdaptDataTable,
  FilterRow: AdaptFilterHeaderRow,
  features: () => standardFeatures({ filters: [] }),
  server: { renderApplication, provideServerRendering },
}))
  it(test.name, test.run);
