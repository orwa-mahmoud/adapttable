/**
 * Static files of a built site, as the scripts that serve one answer them:
 * the content type of each extension, the file a URL path names inside a
 * folder, and the response that streams it.
 */
import { createReadStream, existsSync, statSync } from "node:fs";
import { extname, isAbsolute, join, relative } from "node:path";

/** The content type of every extension a built site ships. */
export const CONTENT_TYPES = new Map(
  Object.entries({
    ".css": "text/css; charset=utf-8",
    ".html": "text/html; charset=utf-8",
    ".js": "text/javascript; charset=utf-8",
    ".json": "application/json; charset=utf-8",
    ".map": "application/json; charset=utf-8",
    ".png": "image/png",
    ".svg": "image/svg+xml",
    ".webp": "image/webp",
    ".woff": "font/woff",
    ".woff2": "font/woff2",
  })
);

/**
 * The path a request URL names, decoded and without its query.
 *
 * @param {string} url The request's URL.
 * @returns {string | null} The path, or null when it does not decode.
 */
export function requestPath(url) {
  try {
    return decodeURIComponent(url.split("?")[0] ?? "");
  } catch {
    return null;
  }
}

/**
 * The file a decoded URL path names inside `directory`. A directory route
 * (`/mui/realtime/`) is answered by its `index.html`.
 *
 * @param {string} directory The folder being served.
 * @param {string} path The decoded URL path.
 * @returns {string | null} The file, or null when the path names none or
 *   reaches outside the folder.
 */
export function fileWithin(directory, path) {
  const parts = [];
  for (const part of path.split("/")) {
    if (part === "" || part === ".") continue;
    if (part === ".." || part.includes("\0")) return null;
    parts.push(part);
  }
  const target = parts.length === 0 ? directory : join(directory, ...parts);
  const rel = relative(directory, target);
  if (rel.startsWith("..") || isAbsolute(rel)) return null;

  if (existsSync(target) && statSync(target).isFile()) return target;
  const index = join(target, "index.html");
  return existsSync(index) ? index : null;
}

/** Whether an error is the client closing its side of the connection. */
export function isClientAbort(err) {
  const code = err && typeof err === "object" && "code" in err ? err.code : "";
  return (
    code === "EPIPE" ||
    code === "ECONNRESET" ||
    code === "ERR_STREAM_DESTROYED" ||
    code === "ERR_STREAM_PREMATURE_CLOSE"
  );
}

/**
 * Answer a request with a file, never cached, so a client always reads the
 * build on disk.
 *
 * A browser aborts in-flight requests when it navigates away. The file stream
 * is destroyed with the response, so an abort ends one response and never the
 * process that serves the rest.
 *
 * @param {import("node:http").ServerResponse | import("node:http2").Http2ServerResponse} res
 * @param {string} file The file to send.
 */
export function sendFile(res, file) {
  res.writeHead(200, {
    "Content-Type":
      CONTENT_TYPES.get(extname(file)) ?? "application/octet-stream",
    "Cache-Control": "no-store",
  });
  const stream = createReadStream(file);
  const abort = () => {
    stream.destroy();
    if (!res.writableEnded) res.destroy();
  };
  stream.on("error", abort);
  res.on("error", abort);
  res.on("close", () => stream.destroy());
  stream.pipe(res);
}

/**
 * Answer a request for a path that names no file.
 *
 * @param {import("node:http").ServerResponse | import("node:http2").Http2ServerResponse} res
 */
export function sendNotFound(res) {
  res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
  res.end("not found");
}
