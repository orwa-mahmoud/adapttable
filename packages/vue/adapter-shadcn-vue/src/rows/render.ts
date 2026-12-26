import { rowActionsDraw } from "@adapttable/vue/adapter";

import { ShadcnRowActions } from "./RowActions";

/** Row pinning and explicit actions share one optional native action surface. */
export const shadcnRowActionsRender =
  /* @__PURE__ */ rowActionsDraw(ShadcnRowActions);
