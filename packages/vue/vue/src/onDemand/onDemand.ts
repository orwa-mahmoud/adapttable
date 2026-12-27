import { devWarn } from "@adapttable/core/binding";
import { type ShallowRef, shallowRef } from "vue";

/** A module of a kit's own that is loaded the first time it is needed. */
export interface OnDemand<TPart> {
  /** What the module holds; `undefined` until it is here, or if it failed. */
  readonly loaded: Readonly<ShallowRef<TPart | undefined>>;
  /** Asks for the module. Only the first call loads it. */
  readonly request: () => void;
}

/**
 * Loads a part of a kit's UI library the first time something asks for it, so
 * a bundler gives it a chunk of its own. What is drawn meanwhile stays when
 * the chunk does not load: the document does not ask for it again. Ask from a
 * mounted component, so that a server never does.
 *
 * @param load - Imports the module, as `() => import("./part")`.
 *
 * @public
 */
/* @__NO_SIDE_EFFECTS__ */
export function onDemand<TPart>(load: () => Promise<TPart>): OnDemand<TPart> {
  const loaded = shallowRef<TPart>();
  let asked = false;
  return {
    loaded,
    request() {
      if (asked) return;
      asked = true;
      load().then(
        (part) => {
          loaded.value = part;
        },
        (error: unknown) => {
          devWarn(
            "A part of the UI library did not load, so the browser's own control stays. Reload the page to try again.",
            error
          );
        }
      );
    },
  };
}
