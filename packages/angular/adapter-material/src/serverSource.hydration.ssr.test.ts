// @vitest-environment jsdom
import "@angular/compiler";

import { AdaptFilterHeaderRow } from "@adapttable/angular-material/header-filters";
import { standardFeatures } from "@adapttable/angular-material/preset";
import { rowActions } from "@adapttable/angular-material/row-actions";
import { rowPinning } from "@adapttable/angular-material/row-pinning";
import { selection } from "@adapttable/angular-material/selection";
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
  FilterRow: AdaptFilterHeaderRow,
  features: () => standardFeatures({ filters: [] }),
  rowControls: { rowActions, rowPinning, selection },
  server: { renderApplication, provideServerRendering },
}))
  it(test.name, test.run);
