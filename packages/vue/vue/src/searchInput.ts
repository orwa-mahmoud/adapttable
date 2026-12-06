/**
 * A search box that types fast and commits slowly: the text follows every
 * keystroke, and the term reaches the view state once typing pauses or the
 * box loses focus.
 */
import {
  onScopeDispose,
  type ShallowRef,
  shallowRef,
  watch,
  type WatchSource,
} from "vue";

const nothingToDisarm = (): void => undefined;

/** Commit a pending search term when the focused input blurs. */
function commitSearchOnBlur(commit: () => void): () => void {
  if (typeof document === "undefined") return nothingToDisarm;
  const target = document.activeElement;
  if (!(target instanceof HTMLElement) || target === document.body)
    return nothingToDisarm;
  const onBlur = (): void => {
    commit();
  };
  target.addEventListener("blur", onBlur, { once: true });
  return () => {
    target.removeEventListener("blur", onBlur);
  };
}

/** The live text of a debounced search box, and its setters. */
export interface SearchInput {
  /** What the box shows, committed or not. */
  readonly value: Readonly<ShallowRef<string>>;
  /** Type into the box; the term commits after the delay or on blur. */
  readonly setValue: (value: string) => void;
  /** Commit a term now, skipping the delay. */
  readonly commit: (value: string) => void;
}

/** What {@link useSearchInput} reads and writes. */
export interface SearchInputOptions {
  /** The committed search term. */
  readonly committed: () => string;
  /** Anything else whose change replaces the text with the committed term. */
  readonly resets?: readonly WatchSource<unknown>[];
  /** Commit a term to the view state. */
  readonly setSearch: (term: string) => void;
  /** The debounce delay; zero or less commits on every keystroke. */
  readonly delayMs: () => number;
  /** Whether the owning scope is live; a dead one never schedules a commit. */
  readonly active: () => boolean;
}

/**
 * Bridge the box to the committed search. A change to the committed term —
 * the back button, a deep link, clear-all, the assistant — replaces the text
 * and drops a pending commit.
 */
export function useSearchInput(options: SearchInputOptions): SearchInput {
  const value = shallowRef(options.committed());
  let timer: ReturnType<typeof setTimeout> | undefined;
  let disarmBlur: (() => void) | undefined;
  const cancel = (): void => {
    if (timer !== undefined) clearTimeout(timer);
    timer = undefined;
    disarmBlur?.();
    disarmBlur = undefined;
  };
  watch(
    [options.committed, ...(options.resets ?? [])],
    () => {
      cancel();
      value.value = options.committed();
    },
    { flush: "sync" }
  );
  watch(
    options.active,
    (enabled) => {
      if (!enabled) cancel();
    },
    { flush: "sync" }
  );
  onScopeDispose(cancel);
  const commit = (term: string): void => {
    cancel();
    value.value = term;
    options.setSearch(term);
  };
  const setValue = (typed: string): void => {
    cancel();
    value.value = typed;
    if (options.delayMs() <= 0) {
      commit(typed);
      return;
    }
    if (!options.active()) return;
    timer = setTimeout(() => {
      cancel();
      options.setSearch(typed);
    }, options.delayMs());
    // Leaving the box commits now, so the next control the user reaches acts
    // on the term they typed rather than racing the delay.
    disarmBlur = commitSearchOnBlur(() => {
      cancel();
      options.setSearch(typed);
    });
  };
  return { value, setValue, commit };
}
