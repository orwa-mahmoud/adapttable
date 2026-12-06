/**
 * Public window hooks, kept as their own entry so the shell's on-demand
 * loader is not a static import of the adapter.
 */
export type { FeatureRender } from "./features/providers";
export type { KeyedWindow, KeyedWindowSlotProps } from "./features/slotKeys";
export { KEYED_WINDOW } from "./features/slotKeys";
export {
  KEYED_WINDOW_RENDER,
  useKeyedVirtualization,
  useTableVirtualization,
  type UseTableVirtualizationOptions,
} from "./virtual/windowForwards";
