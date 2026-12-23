// @vitest-environment jsdom
import "@angular/compiler";

import { standardFeatures } from "@adapttable/angular-material/preset";
import {
  provideServerRendering,
  renderApplication,
} from "@angular/platform-server";
import { it } from "vitest";

import { serverSourceHydrationTests } from "../../angular/test/kit/suites/serverSourceHydration";
import { AdaptDataTable } from "./dataTable";

for (const test of serverSourceHydrationTests({
  name: "Angular Material",
  Table: AdaptDataTable,
  features: () => standardFeatures({ filters: [] }),
  server: { renderApplication, provideServerRendering },
}))
  it(test.name, test.run);
