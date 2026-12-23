// Generated from the ng-bootstrap kit's file by scripts/angular-bootstrap-shared.mjs. Edit that one.
// @vitest-environment jsdom
import "@angular/compiler";

import { standardFeatures } from "@adapttable/ngx-bootstrap/preset";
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
  features: () => standardFeatures({ filters: [] }),
  server: { renderApplication, provideServerRendering },
}))
  it(test.name, test.run);
