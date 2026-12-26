import "../entry-navigation-shell";
import "./vuestic-ui-icons.css";
import "vuestic-ui/dist/vuestic-ui.css";
import "@adapttable/vuestic-ui/styles.css";

import { createApp } from "vue";
import { createVuestic } from "vuestic-ui";

import Demo from "./VuesticUiShowcase.vue";

createApp(Demo).use(createVuestic()).mount("#root");
