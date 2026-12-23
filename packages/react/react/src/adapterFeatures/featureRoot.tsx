"use no memo";

import { CONTEXT_MENU_LIVE, SIDE_PANEL } from "@adapttable/core/binding";
import type { ReactNode } from "react";

import { FeatureSlot, useFeatureSlotFilled } from "../features/providers";
import { type ContextMenuLiveSlotProps } from "../features/slotKeys";

/**
 * Mount a composed context-menu feature around an adapter's table region.
 *
 * @public
 */
export function ContextMenuLiveGate({
  props,
  children,
}: {
  readonly props: Omit<ContextMenuLiveSlotProps<unknown>, "children">;
  readonly children: (regionProps: Record<string, unknown>) => ReactNode;
}): ReactNode {
  const filled = useFeatureSlotFilled(CONTEXT_MENU_LIVE);
  return filled ? (
    <FeatureSlot slot={CONTEXT_MENU_LIVE} props={{ ...props, children }} />
  ) : (
    children({})
  );
}

/**
 * Place a composed side panel beside an adapter's table region.
 *
 * The helper owns only invariant flex structure. The panel itself, including
 * its portal, controls, focus behavior and pixels, remains kit-owned. While
 * the region is `reserved` it stands with no panel open, so a panel that opens
 * or closes leaves the table, its scroll position and its focus alone.
 *
 * @public
 */
export function OptionalSidePanel({
  side,
  body,
  panel,
  reserved = false,
}: {
  readonly side?: "start" | "end";
  readonly body: ReactNode;
  readonly panel: ReactNode;
  /** Keeps the region while no panel is open. */
  readonly reserved?: boolean;
}): ReactNode {
  const filled = useFeatureSlotFilled(SIDE_PANEL);
  const alongside = filled && (reserved || (panel != null && panel !== false));
  return !alongside ? (
    body
  ) : (
    <div
      data-adapttable-part="table-region"
      style={{
        display: "flex",
        gap: 12,
        alignItems: "flex-start",
        flexDirection: side === "start" ? "row-reverse" : "row",
      }}
    >
      <div
        data-adapttable-part="table-region-main"
        style={{ flex: 1, minWidth: 0 }}
      >
        {body}
      </div>
      {panel}
    </div>
  );
}
