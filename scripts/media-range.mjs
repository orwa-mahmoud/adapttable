/**
 * Byte ranges for the videos a Worker serves from its static assets.
 *
 * A Worker answers a `Range` request for a static file with the whole file
 * and no `Content-Range`, and Safari plays a video only from partial answers.
 * So requests for videos run this handler, which reads the file from the
 * assets binding and answers the range itself. Every other request goes to
 * the assets untouched.
 *
 * The file is plain web-standard JavaScript (`Request`, `Response`,
 * `Headers`), so the Worker runtime and Node both run it.
 */

/** A file whose name carries its version never changes: cache it for a year. */
export const IMMUTABLE_CACHE_CONTROL = "public, max-age=31536000, immutable";

/** The extension of the files that are answered in ranges. */
export const RANGED_EXTENSION = ".mp4";

const SINGLE_RANGE = /^bytes=(\d*)-(\d*)$/;

/**
 * The bytes a `Range` header asks for.
 *
 * @param {string | null | undefined} header - The header's value.
 * @param {number} size - The file's size in bytes.
 * @returns {{ start: number, end: number } | "unsatisfiable" | null} The
 *   first and last byte, `"unsatisfiable"` when the range starts past the
 *   file, or `null` when the whole file is the answer: no header, several
 *   ranges, another unit, or an end before the start.
 */
export function parseRange(header, size) {
  const match = SINGLE_RANGE.exec(header?.trim() ?? "");
  if (!match || (match[1] === "" && match[2] === "")) return null;
  const last = size - 1;
  if (match[1] === "") {
    const length = Number(match[2]);
    if (length === 0 || size === 0) return "unsatisfiable";
    return { start: Math.max(size - length, 0), end: last };
  }
  const start = Number(match[1]);
  if (match[2] !== "" && Number(match[2]) < start) return null;
  if (start > last) return "unsatisfiable";
  const end = match[2] === "" ? last : Math.min(Number(match[2]), last);
  return { start, end };
}

/**
 * The answer to a `Range` request for a file that was read whole.
 *
 * @param {Response} file The whole file, as the assets answered it.
 * @param {string} range The request's `Range` header.
 * @param {Headers} headers The headers of the answer.
 * @returns {Promise<Response>}
 */
async function rangeResponse(file, range, headers) {
  const bytes = await file.arrayBuffer();
  const part = parseRange(range, bytes.byteLength);
  if (part === null) return new Response(bytes, { status: 200, headers });
  if (part === "unsatisfiable") {
    headers.set("Content-Range", `bytes */${bytes.byteLength}`);
    headers.delete("Content-Length");
    return new Response(null, { status: 416, headers });
  }
  headers.set(
    "Content-Range",
    `bytes ${part.start}-${part.end}/${bytes.byteLength}`
  );
  headers.set("Content-Length", String(part.end - part.start + 1));
  return new Response(bytes.slice(part.start, part.end + 1), {
    status: 206,
    headers,
  });
}

/**
 * Answer a request for a video: the whole file, or the bytes it asks for.
 *
 * @param {Request} request A GET or a HEAD.
 * @param {{ ASSETS: { fetch: (request: Request) => Promise<Response> } }} env
 * @param {string | undefined} cacheControl
 * @returns {Promise<Response>}
 */
async function serveVideo(request, env, cacheControl) {
  // The assets are asked for the whole file; the range is cut from it.
  const asked = new Headers(request.headers);
  asked.delete("Range");
  asked.delete("If-Range");
  const file = await env.ASSETS.fetch(
    new Request(request.url, { method: request.method, headers: asked })
  );
  if (file.status !== 200 && file.status !== 304) return file;

  const headers = new Headers(file.headers);
  headers.set("Accept-Ranges", "bytes");
  if (cacheControl) headers.set("Cache-Control", cacheControl);

  const range = request.headers.get("Range");
  const validator = request.headers.get("If-Range");
  const fresh = validator === null || validator === file.headers.get("ETag");
  const partial =
    request.method === "GET" && file.status === 200 && range !== null && fresh;
  if (!partial) {
    return new Response(file.body, { status: file.status, headers });
  }
  return rangeResponse(file, range, headers);
}

/**
 * A Worker `fetch` handler that serves videos in byte ranges and leaves every
 * other request to the static assets.
 *
 * @param {{ cacheControl?: string }} [options] - `cacheControl` replaces the
 *   header of the videos, which the assets' `_headers` file cannot reach
 *   because it does not apply to answers a Worker writes.
 * @returns {(request: Request, env: { ASSETS: { fetch: (request: Request) => Promise<Response> } }) => Promise<Response>}
 */
export function mediaHandler({ cacheControl } = {}) {
  return function fetch(request, env) {
    const readable = request.method === "GET" || request.method === "HEAD";
    const video = new URL(request.url).pathname.endsWith(RANGED_EXTENSION);
    if (!readable || !video) return env.ASSETS.fetch(request);
    return serveVideo(request, env, cacheControl);
  };
}
