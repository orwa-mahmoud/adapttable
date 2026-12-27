import { rowReorderControls } from "@adapttable/vue/adapter";
import { h } from "vue";

import { rekaButton } from "../controls/basic";
import { RekaMoveMenu } from "./MoveMenu";

export const rekaReorderControls = /* @__PURE__ */ rowReorderControls({
  button: rekaButton,
  menu: (props) => h(RekaMoveMenu, props),
});
