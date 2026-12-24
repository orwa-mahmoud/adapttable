import { rowReorderControls } from "@adapttable/vue/adapter";
import { h } from "vue";

import QuasarButton from "../controls/QuasarButton.vue";
import { QuasarMoveMenu } from "./QuasarMoveMenu";

export const quasarReorderSlots = /* @__PURE__ */ rowReorderControls({
  button: (attrs, content) =>
    typeof content === "string"
      ? h(QuasarButton, { label: content, attrs })
      : h(QuasarButton, { attrs }, () => content),
  menu: (props) => h(QuasarMoveMenu, { control: props }),
});
