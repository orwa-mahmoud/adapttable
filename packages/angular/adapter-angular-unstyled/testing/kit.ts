import {
  type AngularKitUnderTest,
  partSelector,
} from "../../angular/test/kit/kit";
import { kitComponents } from "../../angular/test/kit/kitComponents";
import { kitFeatures } from "../../angular/test/kit/kitFeatures";
import { AdaptDataTable } from "../src/dataTable";

/** The angular-unstyled kit as the shared Angular kit suites exercise it. */
export const kit: AngularKitUnderTest = {
  name: "angular-unstyled",
  Table: AdaptDataTable,
  features: kitFeatures,
  components: kitComponents,
  kitSelector: partSelector,
};
