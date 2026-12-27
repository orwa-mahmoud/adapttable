import type { AngularKitUnderTest } from "../../angular/test/kit/kit";
import { kitComponents } from "../../angular/test/kit/kitComponents";
import { kitFeatures } from "../../angular/test/kit/kitFeatures";
import { AdaptDataTable } from "../src/dataTable";
import { kitSelector } from "../testUtils";

/** The material kit as the shared Angular kit suites exercise it. */
export const kit: AngularKitUnderTest = {
  name: "angular-material",
  Table: AdaptDataTable,
  features: kitFeatures,
  components: kitComponents,
  kitSelector,
};
