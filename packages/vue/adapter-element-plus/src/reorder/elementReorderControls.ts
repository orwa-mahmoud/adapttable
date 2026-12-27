import { rowReorderControls } from "@adapttable/vue/adapter";
import { h } from "vue";

import { elementButton } from "../controls/button";
import { ElementRowMoveMenu } from "./ElementRowMoveMenu";

export const elementReorderControls = /* @__PURE__ */ rowReorderControls({
  button: (attrs, content) =>
    elementButton({ type: "button", ...attrs }, content),
  menu: (props) => h(ElementRowMoveMenu, props),
});
