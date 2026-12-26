import { rowReorderControls } from "@adapttable/vue/adapter";
import { h } from "vue";

import { NativeRowMoveMenu } from "./NativeRowMoveMenu";

export const nativeReorderControls = /* @__PURE__ */ rowReorderControls({
  button: (attrs, content) =>
    h("button", { type: "button", ...attrs }, content),
  menu: (props) => h(NativeRowMoveMenu, props),
});
