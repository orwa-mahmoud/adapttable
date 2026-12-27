/** The parts of a table that its features bring. */
import { getCurrentScope, type ShallowRef, shallowRef, watch } from "vue";

/**
 * Keeps parts for the scope that is current now, the table's own.
 *
 * @returns What makes and keeps one part: made in that scope the first time
 *   a feature brings it, then kept, so a feature taken out and put back finds
 *   its part as it left it.
 */
export function partKeeper(): <
  TMake extends (...input: never[]) => unknown,
  TPart,
>(
  brought: () => TMake | undefined,
  make: (maker: TMake) => TPart
) => Readonly<ShallowRef<TPart | undefined>> {
  const scope = getCurrentScope();
  return (brought, make) => {
    const part = shallowRef<ReturnType<typeof make>>();
    watch(
      brought,
      (maker) => {
        if (maker && part.value === undefined)
          part.value = scope?.run(() => make(maker));
      },
      { immediate: true, flush: "sync" }
    );
    return part;
  };
}
