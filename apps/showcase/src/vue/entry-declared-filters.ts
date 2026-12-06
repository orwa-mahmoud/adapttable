import "../styles.css";

import { createApp } from "vue";

import DeclaredFiltersDemo from "./DeclaredFiltersDemo.vue";

const root = document.getElementById("root");
if (!root) throw new Error("The Vue showcase page has no #root to mount into.");
document.documentElement.dataset.framework = "vue";
createApp(DeclaredFiltersDemo).mount(root);
