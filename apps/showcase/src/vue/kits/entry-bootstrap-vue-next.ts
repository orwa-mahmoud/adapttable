import "../entry-navigation-shell";
import "bootstrap/dist/css/bootstrap.min.css";
import "bootstrap-vue-next/dist/bootstrap-vue-next.css";
import "@adapttable/bootstrap-vue-next/styles.css";

import { createBootstrap } from "bootstrap-vue-next";
import { createApp } from "vue";

import Demo from "./BootstrapVueNextShowcase.vue";

createApp(Demo).use(createBootstrap()).mount("#root");
