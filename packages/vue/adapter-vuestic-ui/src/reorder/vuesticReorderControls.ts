import { rowReorderControls } from "@adapttable/vue/adapter";
import { h } from "vue";

import { vuesticButton } from "../controls/button";
import { VuesticRowMoveMenu } from "./VuesticRowMoveMenu";

export const vuesticReorderControls = /* @__PURE__ */ rowReorderControls({
  button: (attrs, label) => vuesticButton({ type: "button", ...attrs }, label),
  menu: (props) => h(VuesticRowMoveMenu, props),
});
