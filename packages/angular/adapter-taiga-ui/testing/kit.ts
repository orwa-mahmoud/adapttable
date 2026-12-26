import {
  type AngularKitUnderTest,
  kitPartSelector,
} from "../../angular/test/kit/kit";
import { kitComponents } from "../../angular/test/kit/kitComponents";
import { kitFeatures } from "../../angular/test/kit/kitFeatures";
import { AdaptDataTable } from "../src/dataTable";
import { chooseTaigaOption } from "../src/taigaTestHelpers";

/** The taiga-ui kit as the shared Angular kit suites exercise it. */
export const kit: AngularKitUnderTest = {
  name: "taiga-ui",
  Table: AdaptDataTable,
  features: kitFeatures,
  components: kitComponents,
  kitSelector: kitPartSelector("taiga"),
  async chooseOption(fixture, control, value) {
    if (!(control instanceof HTMLElement) || !control.matches("[tuiSelect]"))
      return false;
    await chooseTaigaOption(fixture, control, value);
    return true;
  },
};
