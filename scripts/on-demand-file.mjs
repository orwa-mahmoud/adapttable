/**
 * A part of a package that ships as a file of its own, loaded on demand.
 *
 * A module that two chunks of an app import statically stays in the first
 * one, and a bundler places a whole file at a time. A lazy part that shares
 * modules with the rest of its package therefore pulls them, and everything
 * they re-export, into the first load. Built as its own entry with its
 * dependencies inside, the part loads whole and leaves the first load alone.
 *
 * The package maps a private import (`"imports"` in its `package.json`) to
 * that file, and this plugin points the loader's dynamic import at it.
 */

/**
 * Rewrite one dynamic import to the package's private import. The build fails
 * when the loader is in the graph and its import was not rewritten, because
 * the import would then resolve into the shared graph and load nothing on
 * demand.
 *
 * @param {object} options
 * @param {RegExp} options.loader - Matches the one module that loads the part.
 * @param {string} options.source - The specifier that module imports.
 * @param {string} options.target - The package's private import for the file.
 */
export function onDemandFile({ loader, source, target }) {
  let loaderSeen = false;
  let rewritten = false;
  return {
    name: `adapttable:on-demand-file(${target})`,
    transform(_code, id) {
      if (loader.test(id)) loaderSeen = true;
      return null;
    },
    resolveId(specifier, importer, extra) {
      if (
        extra.kind === "dynamic-import" &&
        specifier === source &&
        importer !== undefined &&
        loader.test(importer)
      ) {
        rewritten = true;
        return { id: target, external: true };
      }
      return null;
    },
    buildEnd(error) {
      // A build that already failed reports its own error.
      if (error) return;
      if (loaderSeen && !rewritten) {
        throw new Error(
          `The loader no longer imports "${source}"; ${target} would load nothing on demand.`
        );
      }
    },
  };
}
