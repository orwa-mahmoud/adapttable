/**
 * The array a source was given, by the source it became. An in-memory source
 * draws a page of it and an endless server source joins it to the pages before,
 * and only the array itself carries the patches that rekey a row.
 */
const sourceData = new WeakMap<object, readonly unknown[]>();

/**
 * Remember the array behind a source.
 *
 * @param source - The source.
 * @param data - The array it reads.
 * @returns The source.
 */
export function withSourceData<TSource extends object>(
  source: TSource,
  data: readonly unknown[]
): TSource {
  sourceData.set(source, data);
  return source;
}

/**
 * The array whose patches a source's rows follow: the one it was given, or the
 * rows of a source that named none.
 *
 * @param source - The source a table draws.
 * @returns The array.
 */
export function dataOfSource<TRow>(source: {
  readonly rows: readonly TRow[];
}): readonly TRow[] {
  return (sourceData.get(source) as readonly TRow[] | undefined) ?? source.rows;
}
