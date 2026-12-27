import { rowReorderControls } from "@adapttable/vue/adapter";
import { h } from "vue";

import { shadcnAction } from "../tableControls";
import { ShadcnMoveMenu } from "./MoveMenu";

export const shadcnReorderControls = /* @__PURE__ */ rowReorderControls({
  button: shadcnAction,
  menu: (props) => h(ShadcnMoveMenu, props),
});
