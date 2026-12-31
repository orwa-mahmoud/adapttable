/**
 * The web fonts of a built site, served from the host that serves the site.
 *
 * Every demo page links its fonts from Google, and a page counts as loaded
 * only once they arrive. A browser suite opens thousands of pages, so the
 * server asks Google for each stylesheet and font file once, keeps it, and
 * answers every page itself: the same fonts, and no page that waits on the
 * internet connection.
 */

/** Where the served copies live. */
export const FONTS_PATH = "/__adapttable/fonts/";

const STYLESHEET = /https:\/\/fonts\.googleapis\.com\/[^"'()\s<>]+/g;
const FONT_FILE = /https:\/\/fonts\.gstatic\.com\/[^"'()\s<>]+/g;

const ATTEMPTS = 3;
const ATTEMPT_TIMEOUT_MS = 5000;

/** Google answers with the font format the asking browser reads. */
const HEADERS = {
  "User-Agent":
    "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36",
};

/** The address goes in as an argument: a `%` in it is no format directive. */
const warnOnConsole = (message, error) => console.warn("%s", message, error);

/**
 * Keep the fonts a site links.
 *
 * @param {{ fetch?: typeof fetch, warn?: (message: string, error: unknown) => void }} [options]
 *   The request function and where a failed request is reported.
 */
export function createWebFonts({
  fetch: request = fetch,
  warn = warnOnConsole,
} = {}) {
  /** @type {Map<string, Promise<{ type: string, body: Buffer } | null>>} */
  const kept = new Map();
  /**
   * The addresses the site's own pages and stylesheets link, by the path that
   * serves each. A request names one of these and nothing else.
   *
   * @type {Map<string, string>}
   */
  const linked = new Map();

  function servedPath(address) {
    linked.set(FONTS_PATH + address, address);
    return FONTS_PATH + encodeURIComponent(address);
  }

  async function download(address) {
    let failure;
    for (let attempt = 0; attempt < ATTEMPTS; attempt += 1) {
      try {
        const response = await request(address, {
          headers: HEADERS,
          signal: AbortSignal.timeout(ATTEMPT_TIMEOUT_MS),
        });
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const type = response.headers.get("content-type") ?? "";
        const body = Buffer.from(await response.arrayBuffer());
        return {
          type,
          body: type.startsWith("text/css")
            ? Buffer.from(body.toString("utf8").replace(FONT_FILE, servedPath))
            : body,
        };
      } catch (error) {
        failure = error;
      }
    }
    warn(`web fonts: ${address} did not arrive`, failure);
    return null;
  }

  function keep(address) {
    const known = kept.get(address);
    if (known) return known;
    const pending = download(address).then((font) => {
      // Asked again by the next page, once the connection is back.
      if (!font) kept.delete(address);
      return font;
    });
    kept.set(address, pending);
    return pending;
  }

  return {
    /**
     * A page or stylesheet with its font links pointing at the served copies.
     * A stylesheet that did not arrive keeps its own address.
     *
     * @param {string} text The page or stylesheet.
     * @returns {Promise<string>} The same text with local font links.
     */
    async localize(text) {
      const links = [...new Set(text.match(STYLESHEET) ?? [])];
      const arrived = new Map(
        await Promise.all(
          links.map(async (link) => {
            const address = link.replaceAll("&amp;", "&");
            return [link, (await keep(address)) ? servedPath(address) : link];
          })
        )
      );
      return text.replace(STYLESHEET, (link) => arrived.get(link));
    },

    /**
     * The font or stylesheet a request path names.
     *
     * @param {string} path The decoded request path.
     * @returns {Promise<{ type: string, body: Buffer } | null>} Its content, or
     *   null when no page or stylesheet links it.
     */
    async read(path) {
      const address = linked.get(path);
      return address === undefined ? null : keep(address);
    },
  };
}
