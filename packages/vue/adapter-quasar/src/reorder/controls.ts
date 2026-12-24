import { rowReorderControls } from "@adapttable/vue/adapter";
import { h } from "vue";

import QuasarButton from "../controls/QuasarButton.vue";
import { QuasarMoveMenu } from "./QuasarMoveMenu";

export const quasarReorderSlots = /* @__PURE__ */ rowReorderControls({
  button: (attrs, label) => h(QuasarButton, { label, attrs }),
  menu: (props) => h(QuasarMoveMenu, { control: props }),
});
