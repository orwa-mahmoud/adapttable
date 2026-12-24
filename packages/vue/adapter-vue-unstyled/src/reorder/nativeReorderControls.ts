import { rowReorderControls } from "@adapttable/vue/adapter";
import { h } from "vue";

import { NativeRowMoveMenu } from "./NativeRowMoveMenu";

export const nativeReorderControls = /* @__PURE__ */ rowReorderControls({
  button: (attrs, label) => h("button", { type: "button", ...attrs }, label),
  menu: (props) => h(NativeRowMoveMenu, props),
});
