/**
 * The array an in-memory source was given, by the source it became. Its rows
 * are a page of that array, and only the array itself carries the patches
 * that rekey a row.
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
 * The array whose patches a source's rows follow: the one an in-memory source
 * reads, or the rows a server source holds.
 *
 * @param source - The source a table draws.
 * @returns The array.
 */
export function dataOfSource<TRow>(source: {
  readonly rows: readonly TRow[];
}): readonly TRow[] {
  return (sourceData.get(source) as readonly TRow[] | undefined) ?? source.rows;
}
