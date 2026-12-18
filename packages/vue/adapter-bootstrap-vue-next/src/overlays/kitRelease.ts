import { onScopeDispose, type ShallowRef, shallowRef } from "vue";

/** A BootstrapVue Next `show` request, which a handler may cancel. */
export interface ShowRequest {
  preventDefault(): void;
}

export interface KitRelease {
  /** True from the overlay's `hidden` until the kit has dropped its content. */
  readonly releasing: Readonly<ShallowRef<boolean>>;
  /**
   * The overlay's `show` handler. A `show` that comes while the kit releases
   * the content is cancelled and `open` asks for the overlay again through its
   * `modelValue`. Returns whether it was cancelled.
   */
  readonly show: (event: ShowRequest, open?: () => void) => boolean;
  /** The overlay's `hide` handler. */
  readonly hide: () => void;
  /** The overlay's `hidden` handler. */
  readonly hidden: () => void;
}

/**
 * Holds a lazily unmounted BootstrapVue Next overlay closed while the kit
 * releases its content.
 *
 * The kit drops a closed overlay's content in an animation frame it requests
 * as its leave transition ends, right after it emits `hidden`. An overlay
 * opened before that frame renders content the kit then drops, and it stays
 * open with nothing shown. The overlay's `modelValue` is held at `false` until
 * the frame after the kit's. A close that ends after the overlay began opening
 * again holds nothing.
 */
export function useKitRelease(): KitRelease {
  const releasing = shallowRef(false);
  let reopened = false;
  let frame = 0;
  const cancel = () => {
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
  };
  onScopeDispose(cancel);
  return {
    releasing,
    show: (event, open) => {
      if (!releasing.value) {
        reopened = true;
        return false;
      }
      event.preventDefault();
      open?.();
      return true;
    },
    hide: () => {
      reopened = false;
    },
    hidden: () => {
      if (reopened) return;
      cancel();
      releasing.value = true;
      // The kit's frame is requested after `hidden`, so it runs before the
      // second of these.
      frame = requestAnimationFrame(() => {
        frame = requestAnimationFrame(() => {
          frame = 0;
          releasing.value = false;
        });
      });
    },
  };
}
