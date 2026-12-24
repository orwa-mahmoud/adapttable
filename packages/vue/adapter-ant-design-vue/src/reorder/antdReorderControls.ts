import { rowReorderControls } from "@adapttable/vue/adapter";
import { h } from "vue";

import { antdButton } from "../controls/button";
import { AntdRowMoveMenu } from "./AntdRowMoveMenu";

export const antdReorderControls = /* @__PURE__ */ rowReorderControls({
  button: (attrs, label) => antdButton({ type: "button", ...attrs }, label),
  menu: (props) => h(AntdRowMoveMenu, props),
});
