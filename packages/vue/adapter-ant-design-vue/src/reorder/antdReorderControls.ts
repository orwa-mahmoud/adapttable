import { rowReorderControls } from "@adapttable/vue/adapter";
import { h } from "vue";

import { antdButton } from "../controls/button";
import { AntdRowMoveMenu } from "./AntdRowMoveMenu";

export const antdReorderControls = /* @__PURE__ */ rowReorderControls({
  button: (attrs, content) => antdButton({ type: "button", ...attrs }, content),
  menu: (props) => h(AntdRowMoveMenu, props),
});
