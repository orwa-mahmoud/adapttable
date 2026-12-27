// @vitest-environment jsdom
import "@angular/compiler";

import { AdaptFilterHeaderRow } from "@adapttable/ng-zorro/header-filters";
import { standardFeatures } from "@adapttable/ng-zorro/preset";
import { rowActions } from "@adapttable/ng-zorro/row-actions";
import { rowPinning } from "@adapttable/ng-zorro/row-pinning";
import { selection } from "@adapttable/ng-zorro/selection";
import {
  provideServerRendering,
  renderApplication,
} from "@angular/platform-server";
import { it } from "vitest";

import { serverSourceHydrationTests } from "../../angular/test/kit/suites/serverSourceHydration";
import { AdaptDataTable } from "./dataTable";

for (const test of serverSourceHydrationTests({
  name: "NG-ZORRO",
  Table: AdaptDataTable,
  FilterRow: AdaptFilterHeaderRow,
  features: () => standardFeatures({ filters: [] }),
  rowControls: { rowActions, rowPinning, selection },
  server: { renderApplication, provideServerRendering },
}))
  it(test.name, test.run);
