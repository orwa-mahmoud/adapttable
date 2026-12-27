import { expect } from "@playwright/test";

import { button, closeFilters, filtersSurface, rows } from "../kit";
import { BODY, type ClipStep, ENGLISH } from "./step";

/** Open the filters, narrow the table to one person, clear the chip. */
export const filtering: ClipStep = {
  crop: BODY,
  query: ENGLISH,
  async play(stage) {
    await stage.hold(800);

    await stage.step("open the filters");
    stage.mark("tour");
    await stage.click(button(stage, "Filters"));
    const surface = filtersSurface(stage);
    await stage.show(surface);

    await stage.step("filter by person");
    await stage.type(
      surface.getByRole("textbox", { name: "Person", exact: true }),
      "Sefa Demir"
    );
    await expect(rows(stage)).toHaveCount(1);
    await stage.hold(500);

    await stage.step("close the filters");
    await closeFilters(stage, surface);
    stage.mark("poster");
    await stage.hold(1000);

    await stage.step("remove the chip");
    await stage.click(stage.part("chip-remove").first());
    await expect(stage.part("chip-remove")).toHaveCount(0);
    await expect(rows(stage)).not.toHaveCount(1);
    await stage.hold(900);
  },
};
