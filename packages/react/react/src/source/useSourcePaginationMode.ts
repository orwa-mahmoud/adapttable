import type {
  PaginationMode,
  ResolvedPaginationMode,
  TableSource,
} from "@adapttable/core";
import { resolvePaginationMode } from "@adapttable/core/binding";
import { useCallback, useRef, useState } from "react";

/** How a server source pages, and how the table drawing it has a say. */
export interface SourcePaginationMode {
  /** The mode the source works in this render. */
  readonly mode: ResolvedPaginationMode;
  /** Published on the source; absent when the source was given its own mode. */
  readonly request: TableSource<unknown>["requestPaginationMode"];
  /**
   * Whether the source may act on the render just committed: send its query,
   * record its cursor, clamp its page. Call it once in each commit's effect.
   *
   * Not while a render in another mode is on its way: a table asks for its
   * mode as it mounts, before the source sends its first query. And not on a
   * page past the first when pages turn into load-more, which has no way back
   * to the pages before; the list starts from the top instead.
   */
  readonly settle: (page: number, setPage: (page: number) => void) => boolean;
}

/**
 * The pagination mode of a server source: its own when it was given one,
 * otherwise the one the table drawing it was given.
 *
 * @param own - The source's own `paginationMode`, if any.
 * @param isMobile - What `"auto"` resolves by.
 * @returns The mode, how the table asks for one, and when to act on it.
 */
export function useSourcePaginationMode(
  own: PaginationMode | undefined,
  isMobile: boolean
): SourcePaginationMode {
  const [asked, setAsked] = useState<PaginationMode>();
  const latest = useRef<PaginationMode>(undefined);
  const wasPaged = useRef(false);
  const request = useCallback((mode: PaginationMode | undefined) => {
    latest.current = mode;
    setAsked(mode);
  }, []);
  const mode = resolvePaginationMode(own ?? asked ?? "auto", isMobile);
  return {
    mode,
    request: own === undefined ? request : undefined,
    settle: (page, setPage) => {
      const turned = wasPaged.current && mode === "infinite";
      wasPaged.current = mode === "paged";
      if (own === undefined && latest.current !== asked) return false;
      if (!turned || page === 1) return true;
      setPage(1);
      return false;
    },
  };
}
