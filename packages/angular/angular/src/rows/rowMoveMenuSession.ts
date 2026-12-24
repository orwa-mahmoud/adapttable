import {
  restoreFocusSoon,
  type RowMoveMenuSlotProps,
} from "@adapttable/core/binding";
import {
  afterNextRender,
  effect,
  inject,
  Injector,
  type Signal,
} from "@angular/core";

/**
 * What a kit's row move menu tells {@link injectRowMoveMenuSession}.
 *
 * @public
 */
export interface RowMoveMenuSessionOptions {
  /** The menu's slot props. */
  readonly props: Signal<RowMoveMenuSlotProps>;
  /** Close the kit's own menu. */
  readonly close: () => void;
  /** The button the menu opens from. */
  readonly trigger: () => HTMLElement | null | undefined;
  /**
   * Whether an Escape on the page answers the question no. Without it every
   * Escape does; a kit whose library hears the key itself says `false`.
   */
  readonly takesEscape?: (event: KeyboardEvent) => boolean;
}

/**
 * How a row move menu ends, whatever draws it.
 *
 * @public
 */
export interface RowMoveMenuSession {
  /** Move to a chosen destination: the menu stays only to ask about it. */
  readonly select: (action: () => void) => void;
  /** Give an answer once, close the menu and hand the focus back. */
  readonly finish: (action: () => void) => void;
  /**
   * Follow the library's own opening and closing: a question the menu closes
   * on, as a press outside it does, is answered no.
   */
  readonly openChanged: (open: boolean) => void;
}

/**
 * The session of a row move menu: a chosen destination closes the menu unless
 * the move asks first, and a question gets one answer, by its buttons, Escape
 * or a close. Call it in an injection context.
 *
 * @param options - See {@link RowMoveMenuSessionOptions}.
 * @returns What the kit's controls call.
 *
 * @public
 */
export function injectRowMoveMenuSession({
  props,
  close,
  trigger,
  takesEscape,
}: RowMoveMenuSessionOptions): RowMoveMenuSession {
  const injector = inject(Injector);
  /** The question already answered, until the menu opens again. */
  let answered: RowMoveMenuSlotProps["confirmation"];

  const finish = (action: () => void): void => {
    const { confirmation } = props();
    if (!confirmation || confirmation !== answered) {
      answered = confirmation;
      action();
    }
    close();
    const button = trigger() ?? null;
    queueMicrotask(() => {
      restoreFocusSoon(button);
    });
  };

  effect((onCleanup) => {
    const { confirmation } = props();
    if (!confirmation) return;
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key !== "Escape" || takesEscape?.(event) === false) return;
      event.preventDefault();
      finish(confirmation.onCancel);
    };
    document.addEventListener("keydown", onKeyDown);
    onCleanup(() => {
      document.removeEventListener("keydown", onKeyDown);
    });
  });

  return {
    finish,
    select: (action) => {
      action();
      afterNextRender(
        () => {
          if (!props().confirmation) finish(() => undefined);
        },
        { injector }
      );
    },
    openChanged: (open) => {
      const { confirmation } = props();
      if (open) answered = undefined;
      else if (confirmation && confirmation !== answered) {
        answered = confirmation;
        confirmation.onCancel();
      }
    },
  };
}
