import { rowReorderControls } from "@adapttable/vue/adapter";
import { h } from "vue";

import { bvnButton } from "../controls/button";
import { BvnRowMoveMenu } from "./BvnRowMoveMenu";

export const bvnReorderControls = /* @__PURE__ */ rowReorderControls({
  button: (attrs, label) => bvnButton({ type: "button", ...attrs }, label),
  menu: (props) => h(BvnRowMoveMenu, props),
});
