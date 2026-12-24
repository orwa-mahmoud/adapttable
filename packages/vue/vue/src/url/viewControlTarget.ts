/** How large a small button of the saved views is, at least. */
import { computed, type ShallowRef } from "vue";

import { useViewportMobile } from "../source/sourceLifecycle";

const sized = (size: string) =>
  ({ flex: "0 0 auto", minWidth: size, minHeight: size }) as const;
const POINTER = sized("24px");
const TOUCH = sized("44px");

/**
 * The least size of a saved view's icon button: 24 px, and 44 px on a phone.
 * The panel and the menu are also mounted beside a table, so they read the
 * screen's width themselves.
 *
 * @returns The button's style.
 */
export function useViewControlTarget(): Readonly<
  ShallowRef<typeof POINTER | typeof TOUCH>
> {
  const mobile = useViewportMobile({});
  return computed(() => (mobile.value ? TOUCH : POINTER));
}
