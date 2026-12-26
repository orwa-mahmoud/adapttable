import { rowReorderControls } from "@adapttable/vue/adapter";
import { h } from "vue";

import { vuesticButton } from "../controls/button";
import { VuesticRowMoveMenu } from "./VuesticRowMoveMenu";

export const vuesticReorderControls = /* @__PURE__ */ rowReorderControls({
  button: (attrs, content) =>
    vuesticButton({ type: "button", ...attrs }, content),
  menu: (props) => h(VuesticRowMoveMenu, props),
});
