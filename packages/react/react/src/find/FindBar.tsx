/**
 * Find-bar layout. Structure only — adapters pass the search field and
 * the previous / next / close buttons the end user clicks.
 */

import {
  FIND_LABELS,
  type FindBarProps,
  type FindBarSlots as NeutralFindBarSlots,
  findMatchCountText,
  type FindSearchProps as NeutralFindSearchProps,
  focusedElement,
  handleFindBarKey,
  resolveFeatureLabels,
} from "@adapttable/core/binding";
import {
  type KeyboardEvent,
  type ReactElement,
  type ReactNode,
  useCallback,
  useEffect,
  useRef,
} from "react";

import { focusEditorOnMount } from "../editing/editableCellController";
import { refocusOnceLost } from "../overlays/keepFocusNear";

const FIND_GROUPS = [FIND_LABELS] as const;

export type { FindInTableState } from "./useFindInTable";
export type {
  FindBarProps,
  FindButtonKind,
  FindButtonProps,
} from "@adapttable/core/binding";

/**
 * Kit search field the find bar calls — `@adapttable/core`'s
 * `FindSearchProps` with React's key event.
 *
 * @public
 */
export type FindSearchProps = NeutralFindSearchProps<
  KeyboardEvent<HTMLElement>
>;

/**
 * Adapter-supplied controls for {@link FindBarChrome} — `@adapttable/core`'s
 * `FindBarSlots` drawing React nodes.
 *
 * @public
 */
export type FindBarSlots = NeutralFindBarSlots<
  ReactNode,
  KeyboardEvent<HTMLElement>
>;

/**
 * Props for {@link FindBarChrome}.
 *
 * @public
 */
export interface FindBarChromeProps extends FindBarProps {
  /** The kit's components for each part. */
  readonly slots: FindBarSlots;
}

/**
 * Renders the find bar, or nothing when it is closed — so an adapter renders
 * it unconditionally and the opt-in promise still holds.
 *
 * Enter walks forward, Shift+Enter walks back and Escape closes, which is what
 * every find bar does and therefore what nobody should have to learn.
 *
 * @public
 */
export function FindBarChrome({
  find,
  labels,
  className,
  slots,
}: Readonly<FindBarChromeProps>): ReactElement | null {
  // The control or cell find was opened from: focus returns there when the
  // bar closes, unless a match or another control has it.
  const opener = useRef<HTMLElement | null>(null);
  // A kit's input may hand the same field over again on every redraw. Only a
  // field that arrives takes the focus.
  const taken = useRef<{ focus: () => void } | null>(null);
  const takeFocus = useCallback((field: { focus: () => void } | null) => {
    if (field === null || field === taken.current) return;
    taken.current = field;
    if (opener.current === null) {
      const active = focusedElement();
      if (active instanceof HTMLElement) opener.current = active;
    }
    focusEditorOnMount(field);
  }, []);
  const { open } = find;
  useEffect(() => {
    if (!open) return undefined;
    return () => {
      const back = opener.current;
      opener.current = null;
      taken.current = null;
      if (back) refocusOnceLost(() => [back]);
    };
  }, [open]);
  if (!open) return null;
  const count = findMatchCountText(labels, find.index, find.matches.length);
  const onKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    handleFindBarKey(event, find);
  };

  const Search = slots.Search;
  const Button = slots.Button;
  const copy = resolveFeatureLabels(labels, FIND_GROUPS);
  return (
    <div
      data-adapttable-part="find-bar"
      className={className}
      style={{
        display: "flex",
        alignItems: "center",
        gap: "0.5em",
        padding: "0.25em 0",
      }}
    >
      <Search
        label={copy.findInTable}
        placeholder={copy.findPlaceholder}
        value={find.query}
        focusRef={takeFocus}
        onChange={find.setQuery}
        onKeyDown={onKeyDown}
      />
      <output data-adapttable-part="find-count">{count}</output>
      <Button
        label={copy.findPrevious}
        part="find-previous"
        kind="previous"
        disabled={find.matches.length === 0}
        onClick={find.previous}
      />
      <Button
        label={copy.findNext}
        part="find-next"
        kind="next"
        disabled={find.matches.length === 0}
        onClick={find.next}
      />
      <Button
        label={copy.findClose}
        part="find-close"
        kind="close"
        onClick={() => {
          find.setOpen(false);
        }}
      />
    </div>
  );
}
