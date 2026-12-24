/** What a filter says when its choices did not load, where the filter is. */
import type { TableLabels } from "@adapttable/core";
import {
  createContext,
  type CSSProperties,
  type ReactElement,
  type ReactNode,
  useState,
} from "react";

/**
 * Tells the field around a control whether the control's choices failed to
 * load. Nothing listens outside {@link LoadedChoices}.
 */
export const OptionsFailure = /* @__PURE__ */ createContext<
  ((failed: boolean) => void) | null
>(null);

const LINE: CSSProperties = { display: "block", overflowWrap: "anywhere" };

/** The line itself. The reason goes to the development log, not to the reader. */
export function OptionsFailureLine({
  labels,
}: Readonly<{
  labels: Pick<Required<TableLabels>, "errorMessage">;
}>): ReactElement {
  return (
    <span
      role="status"
      data-adapttable-part="filter-options-error"
      style={LINE}
    >
      {labels.errorMessage}
    </span>
  );
}

const FIELD: CSSProperties = {
  display: "grid",
  gridTemplateColumns: "minmax(0, 1fr)",
  gap: 4,
};

/**
 * A field whose choices a loader brings, with the line under it while they
 * did not load. The control stays the same element either way.
 */
export function LoadedChoices({
  labels,
  children,
}: Readonly<{
  labels: Pick<Required<TableLabels>, "errorMessage">;
  children?: ReactNode;
}>): ReactElement {
  const [failed, setFailed] = useState(false);
  return (
    <OptionsFailure.Provider value={setFailed}>
      <div style={FIELD}>
        {children}
        {failed ? <OptionsFailureLine labels={labels} /> : null}
      </div>
    </OptionsFailure.Provider>
  );
}
