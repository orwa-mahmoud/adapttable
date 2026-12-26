// @vitest-environment jsdom
import "@angular/compiler";

import { AdaptFilterHeaderRow } from "@adapttable/angular-unstyled/header-filters";
import { standardFeatures } from "@adapttable/angular-unstyled/preset";
import { rowActions } from "@adapttable/angular-unstyled/row-actions";
import { rowPinning } from "@adapttable/angular-unstyled/row-pinning";
import { selection } from "@adapttable/angular-unstyled/selection";
import {
  provideServerRendering,
  renderApplication,
} from "@angular/platform-server";
import { it } from "vitest";

import { serverSourceHydrationTests } from "../../angular/test/kit/suites/serverSourceHydration";
import { AdaptDataTable } from "./dataTable";

for (const test of serverSourceHydrationTests({
  name: "Unstyled",
  Table: AdaptDataTable,
  FilterRow: AdaptFilterHeaderRow,
  features: () => standardFeatures({ filters: [] }),
  rowControls: { rowActions, rowPinning, selection },
  server: { renderApplication, provideServerRendering },
}))
  it(test.name, test.run);
