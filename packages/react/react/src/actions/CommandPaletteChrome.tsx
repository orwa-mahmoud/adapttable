/**
 * The command palette: every table action, findable by typing.
 *
 * A context menu answers "what can I do to this?"; a palette answers "how
 * do I do that?" — and the second question is the one people ask when they
 * cannot find a control. So it lists the same commands, and the list is
 * literally the same objects: no palette-shaped command type exists.
 *
 * Unlike the context menu, focus IS core's problem here. A palette is a
 * modal dialog, and the kits' menu primitives do not model one — their
 * dialogs do, but a dialog is not a listbox and would give the kit's
 * dismissal behaviour without the type-to-filter behaviour that makes a
 * palette a palette. So the pattern is built here, once, correctly:
 *
 * - focus moves to the input on open and back to the opener on close, so
 *   the keyboard user who summoned it is returned to where they were
 * - Tab is trapped inside, because a modal that lets focus wander behind it
 *   is a modal only visually
 * - the arrows move a highlighted option while focus stays in the input,
 *   the combobox pattern — a palette where typing loses the highlight, or
 *   where arrowing loses the caret, is unusable at speed
 * - Enter runs the highlighted command, Escape closes
 *
 * What the kit owns is every visible piece: the dialog surface, the input,
 * the rows.
 */

import { type Command } from "@adapttable/core";
import {
  ACTION_LABELS,
  commandListKeyAction,
  commandListView,
  type CommandPaletteChromeProps as NeutralCommandPaletteChromeProps,
  type CommandPaletteInputProps as NeutralCommandPaletteInputProps,
  type CommandPaletteSlots as NeutralCommandPaletteSlots,
  type CommandPaletteSurfaceProps as NeutralCommandPaletteSurfaceProps,
  createCommandList,
  resolveFeatureLabels,
  runCommand,
  tabTrapTarget,
} from "@adapttable/core/binding";
import {
  type KeyboardEvent,
  type ReactNode,
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { flushSync } from "react-dom";

import { outsideComposition } from "../editing/composition";
import { useFieldEscape } from "../overlays/useFieldEscape";

const ACTION_GROUPS = [ACTION_LABELS] as const;

export type { Command };
export type { CommandPaletteItemProps } from "@adapttable/core/binding";

/**
 * Props an adapter's palette surface receives — `@adapttable/core`'s
 * `CommandPaletteSurfaceProps` drawing React nodes.
 *
 * @public
 */
export type CommandPaletteSurfaceProps =
  NeutralCommandPaletteSurfaceProps<ReactNode>;

/**
 * Props an adapter's search input receives — `@adapttable/core`'s
 * `CommandPaletteInputProps` with React's key event.
 *
 * @public
 */
export type CommandPaletteInputProps = NeutralCommandPaletteInputProps<
  KeyboardEvent<HTMLElement>
>;

/**
 * Adapter-owned rendering for {@link CommandPaletteChrome} —
 * `@adapttable/core`'s `CommandPaletteSlots` drawing React nodes.
 *
 * @public
 */
export type CommandPaletteSlots = NeutralCommandPaletteSlots<
  ReactNode,
  KeyboardEvent<HTMLElement>
>;

/**
 * What the palette needs to render — `@adapttable/core`'s
 * `CommandPaletteChromeProps` with React's slots.
 *
 * @public
 */
export type CommandPaletteChromeProps = NeutralCommandPaletteChromeProps<
  ReactNode,
  KeyboardEvent<HTMLElement>
>;

/** Scroll the highlighted command into the list's view. */
function showOption(id: string): void {
  const option = document.getElementById(id);
  if (option && "scrollIntoView" in option)
    option.scrollIntoView({ block: "nearest" });
}

/** Every element inside that can hold focus, for the Tab trap. */
function focusablesIn(root: HTMLElement | null): HTMLElement[] {
  return [
    ...(root?.querySelectorAll<HTMLElement>(
      'a[href],button:not([disabled]),input:not([disabled]),[tabindex]:not([tabindex="-1"])'
    ) ?? []),
  ];
}

/** Keep what holds the focus, unless something is kept already. */
function rememberFocused(kept: { current: Element | null }): void {
  kept.current ??= document.activeElement;
}

/**
 * Renders the command palette, or nothing when it is closed.
 *
 * @param props - The commands, whether it is open, and the kit's slots.
 * @returns The palette.
 *
 * @public
 */
export function CommandPaletteChrome(
  props: Readonly<CommandPaletteChromeProps>
) {
  const { commands, open, onClose, slots } = props;
  const [list] = useState(createCommandList);
  const snapshot = useSyncExternalStore(
    list.subscribe,
    list.getSnapshot,
    list.getSnapshot
  );
  const surface = useRef<HTMLDivElement | null>(null);
  // The kit's dialog around it, title and padding included.
  const dialog = useRef<HTMLElement | null>(null);
  const takeSurface = useCallback((node: HTMLDivElement | null) => {
    surface.current = node;
    dialog.current = node?.closest<HTMLElement>('[role="dialog"]') ?? node;
  }, []);

  // Clicking away closes it — decided here, beside Escape, rather than by
  // each kit hanging a handler on its scrim. A scrim that listens has to
  // carry an ARIA role to justify the handler, and `presentation` is ignored
  // on an element wrapping a dialog, so the markup ends up claiming
  // something ARIA will not honour. A document listener needs no such claim.
  useEffect(() => {
    if (!open) return undefined;
    const onDown = (event: PointerEvent) => {
      const node = dialog.current;
      if (node && !node.contains(event.target as Node)) onClose();
    };
    document.addEventListener("pointerdown", onDown);
    return () => {
      document.removeEventListener("pointerdown", onDown);
    };
  }, [open, onClose]);
  const input = useRef<HTMLInputElement | null>(null);
  const opener = useRef<Element | null>(null);
  const listId = useId();

  // Answered ahead of every library, and from anywhere in the dialog: one
  // Escape closes the palette and leaves what is open under it.
  useFieldEscape(open, dialog, onClose);

  useEffect(() => {
    if (!open) return;
    list.reset();
    // An effect that runs a second time for the same input, as StrictMode has
    // it, enters the palette again: its cleanup has just left it.
    if (opener.current === null && input.current?.isConnected) {
      rememberFocused(opener);
      input.current.focus();
    }
    return () => {
      const back = opener.current;
      opener.current = null;
      const now = document.activeElement;
      const left =
        now === null || now === document.body || now === input.current;
      // What already took the focus, such as a dialog a command opened, keeps
      // it.
      if (left && back instanceof HTMLElement) back.focus();
    };
  }, [open, list]);

  const view = commandListView(commands, snapshot);
  const { matches, active: clamped } = view;
  const optionId = (command: Command) => `${listId}-${command.key}`;
  const activeId = matches[clamped] && optionId(matches[clamped]);

  const run = (command: Command | undefined) => {
    // Gone before the command runs, with the focus back at the opener: where
    // the command then puts the focus is where it stays.
    runCommand(command, () => flushSync(onClose));
  };

  const onKeyDown = outsideComposition((event: KeyboardEvent<HTMLElement>) => {
    const action = commandListKeyAction(event.key, view);
    if (action) {
      event.preventDefault();
      if (action.kind === "close") onClose();
      else if (action.kind === "run") run(action.command);
      else {
        list.setActive(action.to);
        const next = matches[action.to];
        if (next) showOption(optionId(next));
      }
      return;
    }
    if (event.key !== "Tab") return;
    // The trap. A modal that lets Tab reach the page behind it is a modal to
    // the eye and not to the keyboard.
    const target = tabTrapTarget(
      focusablesIn(surface.current),
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null,
      event.shiftKey
    );
    if (!target) return;
    event.preventDefault();
    target.focus();
  });

  if (!open) return null;
  const labels = resolveFeatureLabels(props.labels, ACTION_GROUPS);
  return (
    <slots.Surface
      label={labels.commandPalette}
      onClose={onClose}
      className={props.className}
    >
      {/* A layout wrapper for the focus trap's bounds — the kit's
          surface around it is the element worth a part name. */}
      <div ref={takeSurface}>
        <slots.Input
          inputProps={{
            value: snapshot.query,
            onChange: (next) => {
              list.setQuery(next);
            },
            onKeyDown,
            // Focus is taken when the element ARRIVES, not when the
            // palette opens. Several kits render their dialog through a
            // portal that mounts a tick later, so an effect on `open`
            // reaches for an input that does not exist yet and focus is
            // left on the body. A redraw hands the same element over again,
            // and that one leaves the focus where the reader put it.
            ref: (element) => {
              if (element === null || element === input.current) return;
              input.current = element;
              // The opener is captured HERE, immediately before focus
              // moves — not in an effect. The ref runs during commit and
              // the effect after it, so an effect would record the input
              // this line is about to focus and close would restore focus
              // to a node that no longer exists.
              rememberFocused(opener);
              element.focus();
            },
            role: "combobox",
            "aria-expanded": true,
            "aria-controls": listId,
            "aria-activedescendant": activeId,
            "aria-label": labels.commandSearch,
            placeholder: labels.commandSearch,
            "data-adapttable-part": "command-input",
          }}
        />
        <div
          id={listId}
          role="listbox"
          aria-label={labels.commandPalette}
          data-adapttable-part="command-list"
        >
          {matches.map((command, index) => (
            <slots.Item
              key={command.key}
              command={command}
              active={index === clamped}
              itemProps={{
                id: optionId(command),
                role: "option",
                "aria-selected": index === clamped,
                "aria-disabled": command.disabled,
                "data-adapttable-part": "command-item",
                onClick: () => {
                  run(command);
                },
                onMouseEnter: () => {
                  list.setActive(index);
                },
              }}
            />
          ))}
        </div>
        {/* Drawn throughout: a status that arrives with its words is not
            read out. */}
        <output>
          {matches.length === 0 && (
            <slots.Empty message={labels.commandEmpty} />
          )}
        </output>
      </div>
    </slots.Surface>
  );
}
