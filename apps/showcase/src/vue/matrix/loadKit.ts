import type { ShowcaseKit } from "./showcaseKit";

/** Only the requested kit and its stylesheets enter this page's runtime graph. */
export const loadVueShowcaseKit = (
  key: string
): Promise<{ kit: ShowcaseKit }> => {
  switch (key) {
    case "vue-unstyled":
      return import("./kits/unstyled");
    case "element-plus":
      return import("./kits/elementPlus");
    case "ant-design-vue":
      return import("./kits/antDesignVue");
    case "vuetify":
      return import("./kits/vuetify");
    case "naive-ui":
      return import("./kits/naiveUi");
    case "reka-ui":
      return import("./kits/rekaUi");
    case "headless-ui":
      return import("./kits/headlessUi");
    case "shadcn-vue":
      return import("./kits/shadcnVue");
    case "nuxt-ui":
      return import("./kits/nuxtUi");
    case "quasar":
      return import("./kits/quasar");
    case "ark-ui":
      return import("./kits/arkUi");
    case "bootstrap-vue-next":
      return import("./kits/bootstrapVueNext");
    case "vuestic-ui":
      return import("./kits/vuesticUi");
    default:
      throw new Error(`No Vue showcase kit for "${key}"`);
  }
};
