/**
 * What the table says out loud when the rows underneath change — the React
 * binding.
 *
 * The wording and the first-settle silence live in core's pure
 * `resolveTableStatus`. This hook keeps the last signature, settles again when
 * the sort, the count, the page, the page size or the rendered row count
 * moves, and hands the result to the table's one status region.
 */

import { useEffect, useRef } from "react";

import { useLatest } from "../hooks/useLatest";

export type { SortDirection } from "@adapttable/core";

import {
  resolveTableStatus,
  type TableStatusAnnouncementOptions,
  type TableStatusSignature,
} from "@adapttable/core/binding";

import { useChangedState } from "../hooks/useChangedState";

export {
  resolveTableStatus,
  type TableStatusAnnouncementOptions,
} from "@adapttable/core/binding";

/**
 * The table's one status region: what it says, and a stable way for a feature
 * to say something there itself. The next settled change of the rows replaces
 * what a feature said.
 */
export function useTableStatus(
  options: TableStatusAnnouncementOptions
): readonly [announcement: string, announce: (message: string) => void] {
  const [announcement, setAnnouncement] = useChangedState("");
  const previous = useRef<TableStatusSignature | undefined>(undefined);
  const latest = useLatest(options);
  // `shown` is in here because it decides the bounds whenever the source
  // reports no limit — leave it out and the message moves while the effect
  // never runs.
  const { sortBy, sortDir, sortLevels, total, pageCount, page, limit, shown } =
    options;
  // By value: a source may hand the same levels over in a new list.
  const levels = sortLevels?.map(({ key, dir }) => `${key}:${dir}`).join(",");
  useEffect(() => {
    const { announcement: next, signature } = resolveTableStatus(
      latest.current,
      previous.current
    );
    previous.current = signature;
    // Written every time, including the empty result. Silence has to CLEAR the
    // region rather than leave the last message sitting in it: React skips the
    // re-render when the value is unchanged, so a message repeated after a
    // silent settle would never alter the DOM text, and `aria-live` fires on
    // nothing.
    setAnnouncement(next);
  }, [
    sortBy,
    sortDir,
    levels,
    total,
    pageCount,
    page,
    limit,
    shown,
    setAnnouncement,
    latest,
  ]);
  return [announcement, setAnnouncement];
}

/**
 * Track the table's row set and sort, and return what to announce.
 *
 * @param options - See `TableStatusAnnouncementOptions`.
 * @returns The current announcement — `""` until something changes.
 *
 * @public
 */
export function useTableStatusAnnouncement(
  options: TableStatusAnnouncementOptions
): string {
  return useTableStatus(options)[0];
}
