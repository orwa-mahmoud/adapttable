/**
 * A host control read from a table link, kept while its data is unchanged.
 *
 * The table publishes a new view after each of its updates, and a component
 * that draws its table beside the control hands the table new options each
 * time it is drawn. A control replaced with every view would draw that
 * component again without end; one replaced when its data changes does not.
 */
import { computed, type ComputedRef } from "vue";

import { sameData } from "../sameData";

/**
 * The control `read` builds, replaced only when its data changes. Its setters
 * may belong to an earlier view: call the ones `read` returns now.
 *
 * @param read - Builds the control from the link's latest view.
 */
export function useLinkedControl<TControl>(
  read: () => TControl
): ComputedRef<TControl> {
  return computed<TControl>((previous) => {
    const next = read();
    return previous !== undefined && sameData(previous, next) ? previous : next;
  });
}
