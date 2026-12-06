/**
 * The window feature object, shared by the public entry and the shell's
 * loader. It does not import the virtualizer, so either side can build the
 * same feature without pulling the other into a plain table.
 */
import {
  VIRTUALIZE_LABELS,
  type VirtualizeInput,
} from "@adapttable/core/binding";

/**
 * The feature a table composes, without the virtualizer.
 * The return type stays inferred so this file does not import the root entry.
 */
export function coreVirtualize(options: VirtualizeInput) {
  const patch =
    typeof options === "boolean"
      ? { virtualize: options }
      : { virtualize: true, ...options };
  return { id: "virtualize", labels: VIRTUALIZE_LABELS, apply: () => patch };
}
