import type { AngularKitUnderTest } from "../../angular/test/kit/kit";
import { kitComponents } from "../../angular/test/kit/kitComponents";
import { kitFeatures } from "../../angular/test/kit/kitFeatures";
import { AdaptDataTable } from "../src/dataTable";
import { ngBootstrapPart } from "../testUtils";

/** The ng-bootstrap kit as the shared Angular kit suites exercise it. */
export const kit: AngularKitUnderTest = {
  name: "ng-bootstrap",
  Table: AdaptDataTable,
  features: kitFeatures,
  components: kitComponents,
  kitSelector: ngBootstrapPart,
};
