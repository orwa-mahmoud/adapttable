import {
  type AngularKitUnderTest,
  kitPartSelector,
} from "../../angular/test/kit/kit";
import { kitComponents } from "../../angular/test/kit/kitComponents";
import { kitFeatures } from "../../angular/test/kit/kitFeatures";
import { AdaptDataTable } from "../src/dataTable";

/** The spartan kit as the shared Angular kit suites exercise it. */
export const kit: AngularKitUnderTest = {
  name: "spartan",
  Table: AdaptDataTable,
  features: kitFeatures,
  components: kitComponents,
  kitSelector: kitPartSelector("spartan"),
};
