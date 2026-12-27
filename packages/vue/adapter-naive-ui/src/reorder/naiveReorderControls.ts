import { rowReorderControls } from "@adapttable/vue/adapter";
import { h } from "vue";

import { naiveButton } from "../controls/button";
import { NaiveRowMoveMenu } from "./NaiveRowMoveMenu";

export const naiveReorderControls = /* @__PURE__ */ rowReorderControls({
  button: (attrs, content) =>
    naiveButton({ type: "button", ...attrs }, content),
  menu: (props) => h(NaiveRowMoveMenu, props),
});
