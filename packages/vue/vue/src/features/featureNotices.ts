/** A feature that cannot run says so on the table root and in the status strip. */
import {
  applyFeatureNoticesAttribute,
  type FeatureNotice,
} from "@adapttable/core/binding";
import { computed, onScopeDispose, shallowRef, watch } from "vue";

import { FEATURE_NOTICES } from "../navigation/contracts";
import type { FeatureMountContext } from "./tableFeature";

/**
 * Raise one kind of notice from the feature that knows of it. The table root
 * lists the active kinds in `data-adapttable-notices`, and the status strip
 * prints their text.
 *
 * @param context - The feature's mount context.
 * @param kind - The notice this feature owns.
 * @param appearance - How the table already looks because of it.
 * @param message - The localized text while the feature cannot run.
 */
export function useFeatureNotice<TRow>(
  context: FeatureMountContext<TRow>,
  kind: FeatureNotice["kind"],
  appearance: FeatureNotice["appearance"],
  message: () => string | false | undefined
): void {
  const board = context.state.get(FEATURE_NOTICES);
  const own = computed(() => {
    const text = context.active.value && message();
    return text === false || text === "" ? undefined : text;
  });
  const write = (text: string | undefined): void => {
    const notices = board.value;
    if (!notices) return;
    const current = notices.value.find((notice) => notice.kind === kind);
    if (current?.message === text) return;
    const others = notices.value.filter((notice) => notice.kind !== kind);
    notices.value =
      text === undefined
        ? others
        : [...others, { kind, appearance, message: text }];
  };
  // The board belongs to the feature that made it and goes with it; a feature
  // that still has a notice then makes the next one.
  watch(
    [own, board],
    ([text, notices]) => {
      if (text !== undefined && !notices)
        context.state.set(FEATURE_NOTICES, shallowRef([]));
      write(text);
    },
    { immediate: true, flush: "sync" }
  );
  const mark = (): void => {
    applyFeatureNoticesAttribute(context.root.value, board.value?.value ?? []);
  };
  watch([() => board.value?.value, context.root], mark, {
    immediate: true,
    flush: "post",
  });
  onScopeDispose(() => {
    write(undefined);
    mark();
  });
}
