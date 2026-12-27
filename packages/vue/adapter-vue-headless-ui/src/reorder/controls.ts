import { rowReorderControls } from "@adapttable/vue/adapter";
import { h } from "vue";

import { headlessButton } from "../controls/basic";
import { HeadlessMoveMenu } from "./MoveMenu";

export const headlessReorderControls = /* @__PURE__ */ rowReorderControls({
  button: headlessButton,
  menu: (props) => h(HeadlessMoveMenu, props),
});
