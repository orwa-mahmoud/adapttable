/** Removable chips for the active filters. */
import type { ActiveFilterChip } from "@adapttable/react";
import type { TableLabels } from "@adapttable/react/adapter";
import type { CSSProperties } from "react";

import type { DataTableClassNames } from "../types";
import { useMobileTarget } from "./mobileTarget";

const LIST: CSSProperties = { listStyle: "none" };

/** A long value breaks inside its chip. */
const CHIP: CSSProperties = { overflowWrap: "anywhere" };

/** A 24 px target that leaves the chip as tall as its text. */
const REMOVE: CSSProperties = {
  minWidth: 24,
  minHeight: 24,
  flexShrink: 0,
  marginBlock: -4,
};

export function Chips({
  chips,
  onClearAll,
  labels,
  classNames,
}: Readonly<{
  chips: readonly ActiveFilterChip[];
  /** Clear-all handler — always defined (`chrome.clearFilters`). */
  onClearAll: () => void;
  labels: Required<TableLabels>;
  classNames: DataTableClassNames;
}>) {
  const touchTarget = useMobileTarget();
  if (chips.length === 0) return null;
  return (
    <ul
      aria-label={labels.filters}
      data-adapttable-part="chips"
      className={classNames.chips}
      style={LIST}
    >
      {chips.map((chip) => (
        <li
          key={chip.key}
          data-adapttable-part="chip"
          className={classNames.chip}
          style={CHIP}
        >
          {chip.label}
          <button
            type="button"
            aria-label={labels.removeFilter(chip.label)}
            data-adapttable-part="chip-remove"
            className={classNames.chipRemove}
            style={touchTarget ?? REMOVE}
            onClick={chip.onRemove}
          >
            ×
          </button>
        </li>
      ))}
      {/* Clear-all wears the same chip part as its siblings, so consumers
          style it for free and no bare list marker leaks through. */}
      <li data-adapttable-part="chip" className={classNames.chip}>
        <button
          type="button"
          data-adapttable-part="chip-remove"
          className={classNames.chipRemove}
          style={touchTarget}
          onClick={onClearAll}
        >
          {labels.clearAll}
        </button>
      </li>
    </ul>
  );
}
