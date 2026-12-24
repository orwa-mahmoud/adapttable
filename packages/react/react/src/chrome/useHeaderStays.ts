import type { ChromeBodyRegion } from "@adapttable/core/binding";
import { chromeEmptyUnderHeader } from "@adapttable/core/binding";
import { useEffect, useState } from "react";

/** What a table draws now, as far as its header is concerned. */
interface HeaderStaysInput {
  readonly body: ChromeBodyRegion;
  readonly emptyVariant: "noData" | "noResults";
  readonly headerFilters: boolean;
  readonly isMobile: boolean;
  /** A load failure is drawn in place of the table. */
  readonly failed: boolean;
}

/** What the table on screen drew. */
interface HeaderHold {
  /** Whether its header can stay over a body without rows. */
  readonly holds: (body: ChromeBodyRegion, narrowed: boolean) => boolean;
  /** Record what is on screen. Idempotent, so a replayed call is safe. */
  readonly commit: (
    body: ChromeBodyRegion,
    shown: boolean,
    narrowed: boolean
  ) => void;
}

function createHeaderHold(): HeaderHold {
  let last: ChromeBodyRegion | undefined;
  let shown = false;
  let narrowed = false;
  // Rows have shown, or a load has ended. A host whose loading starts a
  // moment late draws an empty table first, and that is no answer yet.
  let answered = false;
  return {
    holds: (body, narrowedNow) =>
      shown && (narrowedNow || narrowed) && (body !== "skeleton" || answered),
    commit: (body, nextShown, nextNarrowed) => {
      if (body === "desktop" || body === "mobile") answered = true;
      if (last === "skeleton" && body !== "skeleton") answered = true;
      last = body;
      shown = nextShown;
      narrowed = nextNarrowed;
    },
  };
}

/**
 * Whether the header stays over a table without rows, for the filters in it.
 *
 * It stays when a search or filter matched nothing. A header already on
 * screen also stays while the rows of a changed search or filter are on their
 * way, and when its field is cleared again: the reader is still in that
 * field. A first load draws its skeleton alone.
 *
 * @param input - The body region, why it is empty, and where the filters are.
 * @returns Whether to draw the table without rows above the skeleton or the
 *   empty view.
 */
export function useHeaderStays(input: HeaderStaysInput): boolean {
  const { body, emptyVariant, headerFilters, isMobile, failed } = input;
  const [hold] = useState(createHeaderHold);
  const noResults = emptyVariant === "noResults";
  const stays =
    chromeEmptyUnderHeader(input) ||
    (headerFilters &&
      !isMobile &&
      body !== "desktop" &&
      hold.holds(body, noResults));
  const shown = !failed && (body === "desktop" || stays);
  const narrowed = noResults || stays;
  useEffect(() => {
    hold.commit(body, shown, narrowed);
  }, [hold, body, shown, narrowed]);
  return stays;
}
