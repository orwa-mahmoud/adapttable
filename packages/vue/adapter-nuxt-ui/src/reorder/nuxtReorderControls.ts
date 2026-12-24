import { rowReorderControls } from "@adapttable/vue/adapter";
import { h } from "vue";

import NuxtButton from "../controls/NuxtButton.vue";
import { NuxtRowMoveMenu } from "./NuxtRowMoveMenu";

export const nuxtReorderControls = /* @__PURE__ */ rowReorderControls({
  button: (attrs, label) => h(NuxtButton, { attrs }, () => label),
  grip: (attrs) =>
    h(NuxtButton, { attrs }, () => h("span", { "aria-hidden": true }, "↕")),
  menu: (props) => h(NuxtRowMoveMenu, props),
});
