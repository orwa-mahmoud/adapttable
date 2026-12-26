// Generated from the ng-bootstrap kit's file by scripts/angular-bootstrap-shared.mjs. Edit that one.
// @vitest-environment jsdom
import "@angular/compiler";

import { AdaptFilterHeaderRow } from "@adapttable/ngx-bootstrap/header-filters";
import { standardFeatures } from "@adapttable/ngx-bootstrap/preset";
import { rowActions } from "@adapttable/ngx-bootstrap/row-actions";
import { rowPinning } from "@adapttable/ngx-bootstrap/row-pinning";
import { selection } from "@adapttable/ngx-bootstrap/selection";
import {
  provideServerRendering,
  renderApplication,
} from "@angular/platform-server";
import { it } from "vitest";

import { serverSourceHydrationTests } from "../../angular/test/kit/suites/serverSourceHydration";
import { AdaptDataTable } from "./dataTable";

for (const test of serverSourceHydrationTests({
  name: "ngx-bootstrap",
  Table: AdaptDataTable,
  FilterRow: AdaptFilterHeaderRow,
  features: () => standardFeatures({ filters: [] }),
  rowControls: { rowActions, rowPinning, selection },
  server: { renderApplication, provideServerRendering },
}))
  it(test.name, test.run);
