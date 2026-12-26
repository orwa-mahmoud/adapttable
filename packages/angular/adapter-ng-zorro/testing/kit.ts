import { getDebugNode } from "@angular/core";
import { NzSelectComponent } from "ng-zorro-antd/select";

import type { AngularKitUnderTest } from "../../angular/test/kit/kit";
import { kitComponents } from "../../angular/test/kit/kitComponents";
import { kitFeatures } from "../../angular/test/kit/kitFeatures";
import { AdaptDataTable } from "../src/dataTable";
import { kitSelector } from "../testUtils";

/** The ng-zorro kit as the shared Angular kit suites exercise it. */
export const kit: AngularKitUnderTest = {
  name: "ng-zorro",
  Table: AdaptDataTable,
  features: kitFeatures,
  components: kitComponents,
  kitSelector,
  async chooseOption(fixture, control, value) {
    if (!control.matches("nz-select")) return false;
    const select = getDebugNode(control)?.injector.get(NzSelectComponent);
    if (!select) throw new Error("NG-ZORRO select is not rendered");
    const choice = select.listOfContainerItem.find(
      (item) => item.nzValue === value
    );
    if (!choice) throw new Error(`No select option for ${value}`);
    control.querySelector<HTMLElement>("nz-select-top-control")!.click();
    await fixture.whenStable();
    const popup = select.cdkConnectedOverlay.overlayRef.overlayElement;
    const option = [
      ...popup.querySelectorAll<HTMLElement>("nz-option-item"),
    ].find((item) => item.getAttribute("title") === String(choice.nzLabel));
    if (!option)
      throw new Error(`Option ${String(choice.nzLabel)} is not visible`);
    option.click();
    await fixture.whenStable();
    return true;
  },
};
