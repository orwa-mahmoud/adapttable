import { rowReorderControls } from "@adapttable/vue/adapter";
import { h } from "vue";

import { naiveButton } from "../controls/button";
import { NaiveRowMoveMenu } from "./NaiveRowMoveMenu";

export const naiveReorderControls = /* @__PURE__ */ rowReorderControls({
  button: (attrs, label) => naiveButton({ type: "button", ...attrs }, label),
  menu: (props) => h(NaiveRowMoveMenu, props),
});
