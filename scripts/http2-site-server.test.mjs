import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { connect } from "node:http2";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

import { serveSiteOverHttp2 } from "./http2-site-server.mjs";

/** A served folder holding one page, one nested page and a file beside it. */
async function servedSite(t) {
  const root = mkdtempSync(join(tmpdir(), "adapttable-h2-"));
  const directory = join(root, "site");
  mkdirSync(join(directory, "mui", "scale"), { recursive: true });
  writeFileSync(join(directory, "index.html"), "landing");
  writeFileSync(join(directory, "mui", "scale", "index.html"), "scale page");
  writeFileSync(join(root, "secret.txt"), "outside the site");
  const site = await serveSiteOverHttp2({ directory });
  // The certificate is the server's own, so the client is told to accept it.
  const client = connect(site.origin, { rejectUnauthorized: false });
  t.after(async () => {
    client.close();
    await site.close();
    rmSync(root, { recursive: true, force: true });
  });
  return client;
}

/** One GET over the session: its status, content type and body. */
function get(client, path) {
  return new Promise((resolve, reject) => {
    const request = client.request({ ":path": path });
    let status;
    let type;
    let body = "";
    request.setEncoding("utf8");
    request.on("response", (headers) => {
      status = headers[":status"];
      type = headers["content-type"];
    });
    request.on("data", (chunk) => {
      body += chunk;
    });
    request.on("end", () => resolve({ status, type, body }));
    request.on("error", reject);
    request.end();
  });
}

test("a directory route is answered by its index over HTTP/2", async (t) => {
  const client = await servedSite(t);
  const page = await get(client, "/mui/scale/?rows=100");
  assert.equal(page.status, 200);
  assert.equal(page.type, "text/html; charset=utf-8");
  assert.equal(page.body, "scale page");
});

test("many requests share one connection", async (t) => {
  const client = await servedSite(t);
  const pages = await Promise.all(
    Array.from({ length: 40 }, () => get(client, "/"))
  );
  assert.deepEqual(
    pages.map((page) => page.body),
    Array.from({ length: 40 }, () => "landing")
  );
});

test("a path outside the served folder is not found", async (t) => {
  const client = await servedSite(t);
  for (const path of ["/../secret.txt", "/%2e%2e/secret.txt", "/missing.js"]) {
    assert.equal((await get(client, path)).status, 404, path);
  }
});
