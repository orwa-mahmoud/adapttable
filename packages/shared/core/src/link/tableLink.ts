/**
 * A host-held handle on one live table.
 *
 * The host creates the link and composes its feature into exactly one table.
 */
import type { TableRuntimeView } from "../features/tableRuntime";

/**
 * The live table a link publishes.
 *
 * @public
 */
export interface TableLink<TRow = unknown> {
  /** The live table, or undefined before the table mounted or after it left. */
  readonly current: () => TableRuntimeView<TRow> | undefined;
  /** Called by the binding's link feature after every table render. */
  readonly publish: (view: TableRuntimeView<TRow> | undefined) => void;
  readonly subscribe: (listener: () => void) => () => void;
  /** Moves on every publish that changed `current()`. */
  readonly revision: () => number;
}

/**
 * Claim and release, for the binding that mounts the link. Not on {@link TableLink}.
 *
 * @public
 */
export interface TableLinkHandle<TRow = unknown> extends TableLink<TRow> {
  claim(owner: object): void;
  release(owner: object): void;
}

/**
 * An external store one table publishes into.
 *
 * @public
 */
export function createTableLink<TRow>(): TableLinkHandle<TRow> {
  let view: TableRuntimeView<TRow> | undefined;
  let revision = 0;
  let owner: object | undefined;
  const listeners = new Set<() => void>();
  let notifying = false;
  let again = false;
  const pending = new Set<() => void>();

  const notify = (): void => {
    if (notifying) {
      again = true;
      return;
    }
    notifying = true;
    try {
      do {
        again = false;
        // A removal during a notification applies to the next publish.
        [...listeners].forEach((listener) => listener());
        for (const listener of pending) listeners.add(listener);
        pending.clear();
      } while (again);
    } finally {
      notifying = false;
    }
  };

  return {
    current: () => view,
    revision: () => revision,
    publish(next) {
      if (Object.is(next, view)) return;
      view = next;
      revision += 1;
      notify();
    },
    subscribe(listener) {
      if (notifying) pending.add(listener);
      else listeners.add(listener);
      return () => {
        listeners.delete(listener);
        pending.delete(listener);
      };
    },
    claim(next) {
      if (owner === next) return;
      if (owner !== undefined) {
        throw new Error(
          "tableLink: this link is already composed into another table"
        );
      }
      owner = next;
    },
    release(next) {
      if (owner === next) owner = undefined;
    },
  };
}
