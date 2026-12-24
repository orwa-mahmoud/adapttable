import { rowReorderControls } from "@adapttable/vue/adapter";
import { h } from "vue";

import { arkButton } from "../controls/basic";
import { ArkMoveMenu } from "./MoveMenu";

export const arkReorderControls = /* @__PURE__ */ rowReorderControls({
  button: arkButton,
  menu: (props) => h(ArkMoveMenu, props),
});
