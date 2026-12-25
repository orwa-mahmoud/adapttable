import { createKitFillHandle } from "@adapttable/vue/adapter";

/** Pointer affordance only; the binding supplies the accessible keyboard fill action. */
export const BvnFillHandle = /* @__PURE__ */ createKitFillHandle(
  "BvnFillHandle",
  {
    borderRadius: "var(--adapttable-bootstrap-vue-next-radius-sm, 4px)",
    background: "var(--adapttable-bootstrap-vue-next-primary, #1677ff)",
  }
);
