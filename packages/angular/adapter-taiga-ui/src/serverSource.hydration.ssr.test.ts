// @vitest-environment jsdom
import "@angular/compiler";

import { AdaptFilterHeaderRow } from "@adapttable/taiga-ui/header-filters";
import { standardFeatures } from "@adapttable/taiga-ui/preset";
import { rowActions } from "@adapttable/taiga-ui/row-actions";
import { rowPinning } from "@adapttable/taiga-ui/row-pinning";
import { selection } from "@adapttable/taiga-ui/selection";
import { signal } from "@angular/core";
import {
  provideServerRendering,
  renderApplication,
} from "@angular/platform-server";
import { TUI_DARK_MODE } from "@taiga-ui/core";
import { it } from "vitest";

import { serverSourceHydrationTests } from "../../angular/test/kit/suites/serverSourceHydration";
import { AdaptDataTable } from "./dataTable";
import { provideAdaptTaiga } from "./taigaRoot";

for (const test of serverSourceHydrationTests({
  name: "Taiga UI",
  Table: AdaptDataTable,
  FilterRow: AdaptFilterHeaderRow,
  features: () => standardFeatures({ filters: [] }),
  rowControls: { rowActions, rowPinning, selection },
  server: { renderApplication, provideServerRendering },
  providers: () => [
    ...provideAdaptTaiga(),
    {
      // jsdom has no system media queries; Taiga reads its theme from this.
      provide: TUI_DARK_MODE,
      useFactory: () => {
        const darkMode = signal(false);
        return Object.assign(darkMode, {
          reset: () => {
            darkMode.set(false);
          },
        });
      },
    },
  ],
}))
  it(test.name, test.run);
