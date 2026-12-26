import { rowReorderControls } from "@adapttable/vue/adapter";
import { h } from "vue";

import NuxtButton from "../controls/NuxtButton.vue";
import { NuxtRowMoveMenu } from "./NuxtRowMoveMenu";

export const nuxtReorderControls = /* @__PURE__ */ rowReorderControls({
  button: (attrs, content) => h(NuxtButton, { attrs }, () => content),
  menu: (props) => h(NuxtRowMoveMenu, props),
});
