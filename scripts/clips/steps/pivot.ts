import { expect, type Locator } from "@playwright/test";

import { vueChoice } from "../../../e2e/vue-choice";
import { choose } from "../kit";
import type { Stage } from "../stage";
import { BODY, type ClipStep, ENGLISH } from "./step";

/**
 * The control that adds a field to the pivot's rows. Each framework's page
 * marks the zone its own way.
 */
function addRowField(stage: Stage): Locator {
  const { page, demo } = stage;
  if (stage.kit.framework === "react") {
    return page
      .getByRole("group", { name: "Rows", exact: true })
      .getByRole("combobox", { name: "Add field" });
  }
  if (stage.kit.framework === "vue") {
    return vueChoice(demo.locator('[data-zone="rows"]'), "Add field");
  }
  return page.locator('[data-pivot-zone="rows"]').getByRole("combobox");
}

/** Add a second row field, fold one of the groups it makes, remove it. */
export const pivot: ClipStep = {
  crop: BODY,
  query: ENGLISH,
  async play(stage) {
    const folds = stage.page.getByTestId("pivot-fold");
    await stage.hold(1000);

    await stage.step("add Role to the rows");
    await choose(stage, addRowField(stage), { value: "role", label: "Role" });
    await expect(folds).not.toHaveCount(0);
    await stage.hold(1000);

    await stage.step("fold a group");
    await stage.click(folds.first());
    await expect(folds.first()).toHaveAttribute("aria-expanded", "false");
    stage.mark("poster");
    await stage.hold(1100);

    await stage.step("remove Role");
    await stage.click(
      stage.page
        .getByRole("button", { name: "Remove field: Role", exact: true })
        .first()
    );
    await expect(folds).toHaveCount(0);
    await stage.hold(1000);
  },
};
