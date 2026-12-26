import { changing, choose } from "../kit";
import { partSelector } from "../stage";
import { BODY, type ClipStep, ENGLISH } from "./step";

/** Change how the budget is totalled: sum, then average, then count. */
export const aggregation: ClipStep = {
  crop: BODY,
  query: ENGLISH,
  async play(stage) {
    const operation = stage.demo
      .locator(
        `[data-adapttable-aggregation="budget"] ${partSelector("grouping-aggregation-operation")}`
      )
      .first();
    const totals = stage.part("group-aggregate").filter({ visible: true });
    await stage.hold(1000);

    await stage.step("total the budget as an average");
    await changing(totals, "the totals", () =>
      choose(stage, operation, { value: "avg", label: "Average" })
    );
    stage.mark("poster");
    await stage.hold(1400);

    await stage.step("total the budget as a count");
    await changing(totals, "the totals", () =>
      choose(stage, operation, { value: "count", label: "Count" })
    );
    await stage.hold(1400);
  },
};
