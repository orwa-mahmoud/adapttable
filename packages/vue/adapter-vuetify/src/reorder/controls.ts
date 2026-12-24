import { rowReorderControls } from "@adapttable/vue/adapter";
import { h } from "vue";

import { vuetifyButton } from "../controls";
import { VuetifyMoveMenu } from "./VuetifyMoveMenu";

export const vuetifyReorderSlots = /* @__PURE__ */ rowReorderControls({
  button: vuetifyButton,
  menu: (props) => h(VuetifyMoveMenu, { control: props }),
});
