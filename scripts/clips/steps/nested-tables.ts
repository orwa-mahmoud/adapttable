import { expander, rowOf } from "../kit";
import { BODY, type ClipStep, ENGLISH } from "./step";

/** The page opens with this record's orders shown. */
const OPEN_ROW = "101";

/** The record whose orders the clip opens. */
const NEXT_ROW = "102";

/** Open a second row's nested table, then close the first. */
export const nestedTables: ClipStep = {
  crop: BODY,
  query: ENGLISH,
  async play(stage) {
    await stage.hold(1000);

    await stage.step("open a second row's orders");
    await stage.click(expander(stage, rowOf(stage, NEXT_ROW)));
    stage.mark("poster");
    await stage.hold(1100);

    await stage.step("close the first row's orders");
    await stage.click(expander(stage, rowOf(stage, OPEN_ROW)));
    await stage.hold(1000);
  },
};
