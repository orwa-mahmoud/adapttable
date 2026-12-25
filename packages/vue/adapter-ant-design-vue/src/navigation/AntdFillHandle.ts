import { createKitFillHandle } from "@adapttable/vue/adapter";

/** Pointer affordance only; the binding supplies the accessible keyboard fill action. */
export const AntdFillHandle = /* @__PURE__ */ createKitFillHandle(
  "AntdFillHandle",
  {
    borderRadius: "var(--adapttable-ant-design-vue-radius-sm, 4px)",
    background: "var(--adapttable-ant-design-vue-primary, #1677ff)",
  }
);
