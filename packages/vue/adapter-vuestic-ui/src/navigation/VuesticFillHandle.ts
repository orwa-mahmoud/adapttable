import { createKitFillHandle } from "@adapttable/vue/adapter";

/** Pointer affordance only; the binding supplies the accessible keyboard fill action. */
export const VuesticFillHandle = /* @__PURE__ */ createKitFillHandle(
  "VuesticFillHandle",
  {
    borderRadius: "var(--adapttable-vuestic-ui-radius-sm, 4px)",
    background: "var(--adapttable-vuestic-ui-primary, #1677ff)",
  }
);
