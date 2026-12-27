// @vitest-environment jsdom
import "@angular/compiler";

import { AdaptFilterHeaderRow } from "@adapttable/angular-cdk/header-filters";
import { standardFeatures } from "@adapttable/angular-cdk/preset";
import { rowActions } from "@adapttable/angular-cdk/row-actions";
import { rowPinning } from "@adapttable/angular-cdk/row-pinning";
import { selection } from "@adapttable/angular-cdk/selection";
import {
  provideServerRendering,
  renderApplication,
} from "@angular/platform-server";
import { it } from "vitest";

import { serverSourceHydrationTests } from "../../angular/test/kit/suites/serverSourceHydration";
import { AdaptDataTable } from "./dataTable";

for (const test of serverSourceHydrationTests({
  name: "Angular CDK",
  Table: AdaptDataTable,
  FilterRow: AdaptFilterHeaderRow,
  features: () => standardFeatures({ filters: [] }),
  rowControls: { rowActions, rowPinning, selection },
  server: { renderApplication, provideServerRendering },
}))
  it(test.name, test.run);
