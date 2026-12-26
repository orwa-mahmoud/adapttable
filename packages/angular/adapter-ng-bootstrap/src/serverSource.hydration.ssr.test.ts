// @vitest-environment jsdom
import "@angular/localize/init";
import "@angular/compiler";

import { AdaptFilterHeaderRow } from "@adapttable/ng-bootstrap/header-filters";
import { standardFeatures } from "@adapttable/ng-bootstrap/preset";
import { rowActions } from "@adapttable/ng-bootstrap/row-actions";
import { rowPinning } from "@adapttable/ng-bootstrap/row-pinning";
import { selection } from "@adapttable/ng-bootstrap/selection";
import {
  provideServerRendering,
  renderApplication,
} from "@angular/platform-server";
import { it } from "vitest";

import { serverSourceHydrationTests } from "../../angular/test/kit/suites/serverSourceHydration";
import { AdaptDataTable } from "./dataTable";

for (const test of serverSourceHydrationTests({
  name: "ng-bootstrap",
  Table: AdaptDataTable,
  FilterRow: AdaptFilterHeaderRow,
  features: () => standardFeatures({ filters: [] }),
  rowControls: { rowActions, rowPinning, selection },
  server: { renderApplication, provideServerRendering },
}))
  it(test.name, test.run);
