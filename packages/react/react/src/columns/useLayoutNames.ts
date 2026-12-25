/** The display names a table's column layout gives its columns. */
import type { ColumnLayoutState } from "@adapttable/core";
import { devWarn, missingFeature } from "@adapttable/core/binding";
import { useEffect } from "react";

import { useFeatureSlotFilled } from "../features/providers";
import { COLUMN_LAYOUT_LIVE } from "../features/slotKeys";

/** The layout a table was given. */
interface LayoutProps {
  readonly columnLayout?: Partial<ColumnLayoutState>;
  readonly defaultColumnLayout?: Partial<ColumnLayoutState>;
}

/**
 * The names of the layout a table was given. They apply while a feature owns
 * the column layout.
 *
 * @param props - The table's layout props.
 * @returns The names by column key, or `undefined` when none apply.
 */
export function useLayoutNames({
  columnLayout,
  defaultColumnLayout,
}: LayoutProps): Readonly<Record<string, string>> | undefined {
  const composed = useFeatureSlotFilled(COLUMN_LAYOUT_LIVE);
  return composed ? (columnLayout ?? defaultColumnLayout)?.names : undefined;
}

/**
 * Say in development that the names of a passed layout do not apply without a
 * layout feature, and name one.
 *
 * @param props - The table's layout props.
 */
export function useLayoutNamesWarning({
  columnLayout,
  defaultColumnLayout,
}: LayoutProps): void {
  const composed = useFeatureSlotFilled(COLUMN_LAYOUT_LIVE);
  const names = (columnLayout ?? defaultColumnLayout)?.names;
  useEffect(() => {
    if (composed || names === undefined) return;
    devWarn(() =>
      missingFeature({
        feature: "columnLayout",
        entry: "/column-layout",
        uses: { "the names of a column layout": Object.keys(names) },
      })
    );
  }, [composed, names]);
}
