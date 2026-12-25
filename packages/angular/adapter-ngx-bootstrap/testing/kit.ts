// Generated from the ng-bootstrap kit's file by scripts/angular-bootstrap-shared.mjs. Edit that one.
import type { AngularKitUnderTest } from "../../angular/test/kit/kit";
import { kitComponents } from "../../angular/test/kit/kitComponents";
import { kitFeatures } from "../../angular/test/kit/kitFeatures";
import { AdaptDataTable } from "../src/dataTable";
import { ngxBootstrapPart } from "../testUtils";

/** The ngx-bootstrap kit as the shared Angular kit suites exercise it. */
export const kit: AngularKitUnderTest = {
  name: "ngx-bootstrap",
  Table: AdaptDataTable,
  features: kitFeatures,
  components: kitComponents,
  kitSelector: ngxBootstrapPart,
};
