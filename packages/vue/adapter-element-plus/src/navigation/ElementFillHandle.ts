import { createKitFillHandle } from "@adapttable/vue/adapter";

/** Pointer affordance only; the binding supplies the accessible keyboard fill action. */
export const ElementFillHandle = /* @__PURE__ */ createKitFillHandle(
  "ElementFillHandle",
  {
    borderRadius: "var(--el-border-radius-small)",
    background: "var(--el-color-primary)",
  }
);
