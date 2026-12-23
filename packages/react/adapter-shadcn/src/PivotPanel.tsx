import {
  type DataTableClassNames,
  PivotPanel as UnstyledPivotPanel,
} from "@adapttable/unstyled";
import type { ComponentProps } from "react";

import { shadcnClassNames } from "./classNames";

/**
 * The panel's own classes. They are the panel's rather than the preset's, so
 * a table that has no pivot panel does not load them.
 */
const PIVOT_CLASS_NAMES = {
  pivotPanel: "text-sm text-foreground",
  pivotZone: "m-0 rounded-lg border border-solid border-border bg-card p-3",
  pivotZoneLabel: "px-1 text-xs font-medium text-muted-foreground",
  pivotField: "min-h-8 font-medium",
  pivotButton:
    "inline-grid h-8 w-8 shrink-0 place-items-center rounded-md border-0 bg-transparent p-0 text-sm text-foreground hover:bg-accent hover:text-accent-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-40",
  pivotSelect:
    "h-8 min-w-0 rounded-md border border-solid border-input bg-background px-2 text-sm text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50",
} satisfies Required<
  Pick<
    DataTableClassNames,
    Extract<keyof DataTableClassNames, `pivot${string}`>
  >
>;

/**
 * The pivot configuration panel, pre-styled with **shadcn/ui** tokens: native
 * markup from `@adapttable/unstyled`, with your `classNames` merged per part
 * over the preset's.
 *
 * @public
 */
export function PivotPanel(props: ComponentProps<typeof UnstyledPivotPanel>) {
  const { classNames, ...rest } = props;
  return (
    <UnstyledPivotPanel
      {...rest}
      classNames={{ ...shadcnClassNames, ...PIVOT_CLASS_NAMES, ...classNames }}
    />
  );
}
