import { expect } from "@playwright/test";

import { button, columnMenu } from "../kit";
import { partSelector } from "../stage";
import { BODY, type ClipStep, ENGLISH } from "./step";

/** Hide a column and bring it back, then drag another one wider. */
export const columns: ClipStep = {
  crop: BODY,
  query: ENGLISH,
  async play(stage) {
    const { page, demo } = stage;
    const email = demo.locator('thead [data-column-key="email"]');
    await stage.hold(500);

    await stage.step("open the column menu");
    stage.mark("tour");
    await stage.click(button(stage, "Columns"));
    await stage.show(columnMenu(stage));

    await stage.step("hide the Email column");
    await stage.click(
      page.getByRole("button", { name: "Hide column: Email", exact: true })
    );
    await expect(email.filter({ visible: true })).toHaveCount(0);
    stage.mark("poster");
    await stage.hold(800);

    await stage.step("show the Email column");
    await stage.click(
      page.getByRole("button", { name: "Show column: Email", exact: true })
    );
    await expect(email.filter({ visible: true })).not.toHaveCount(0);
    await stage.hold(400);

    await stage.step("close the column menu");
    await stage.press("Escape", "Esc");
    await stage.hold(300);

    await stage.step("drag the Person column wider");
    const header = demo
      .locator('thead [data-column-key="person"]')
      .filter({ visible: true })
      .first();
    // Some kits fade the handle in only under the pointer.
    await stage.glide(header);
    const handle = header
      .locator(partSelector("resize-handle"))
      .or(
        page.getByRole("button", { name: "Resize column: Person", exact: true })
      )
      .first();
    await stage.drag(handle, { x: 80, y: 0 });
    await stage.hold(900);
  },
};
