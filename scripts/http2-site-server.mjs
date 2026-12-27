/**
 * Serve a built site over HTTP/2, the way a browser meets a published one.
 *
 * A page that loads many small files is slowed by its server long before it is
 * slowed by its code: over HTTP/1.1 a browser opens six connections to a host
 * and every further request waits for one. HTTP/2 sends them all on one
 * connection, so a timing taken from the page is the page's own.
 *
 * Browsers speak HTTP/2 only over TLS, so the server carries a certificate it
 * makes and signs itself for the length of one run. The certificate vouches
 * for nothing: a client must be told to accept it (Playwright's
 * `ignoreHTTPSErrors`).
 */
import { generateKeyPairSync, randomBytes, sign } from "node:crypto";
import { createSecureServer } from "node:http2";

import {
  fileWithin,
  isClientAbort,
  requestPath,
  sendFile,
  sendNotFound,
} from "./static-files.mjs";

/** How long the run's certificate is valid for. */
const CERTIFICATE_MS = 2 * 24 * 60 * 60 * 1000;

/** DER tags of the few ASN.1 types a certificate is built from. */
const TAG = {
  integer: 0x02,
  bitString: 0x03,
  objectId: 0x06,
  utf8String: 0x0c,
  utcTime: 0x17,
  sequence: 0x30,
  set: 0x31,
};

/** `ecdsa-with-SHA256`, 1.2.840.10045.4.3.2. */
const ECDSA_SHA256 = [0x2a, 0x86, 0x48, 0xce, 0x3d, 0x04, 0x03, 0x02];

/** `commonName`, 2.5.4.3. */
const COMMON_NAME = [0x55, 0x04, 0x03];

/** One DER value: its tag, its length and its content. */
function der(tag, ...content) {
  const body = Buffer.concat(content.map((part) => Buffer.from(part)));
  const size = [];
  for (let rest = body.length; rest > 0; rest = Math.floor(rest / 256)) {
    size.unshift(rest % 256);
  }
  const length =
    body.length < 128 ? [body.length] : [128 + size.length, ...size];
  return Buffer.concat([Buffer.from([tag, ...length]), body]);
}

/** A moment as a DER `UTCTime`, `YYMMDDHHMMSSZ`. */
function utcTime(date) {
  const stamp = date.toISOString().replaceAll(/[-:T]/g, "");
  return der(TAG.utcTime, `${stamp.slice(2, 14)}Z`);
}

/** A DER value as PEM text under `label`. */
function pem(label, bytes) {
  const lines = bytes.toString("base64").match(/.{1,64}/g) ?? [];
  return [
    `-----BEGIN ${label}-----`,
    ...lines,
    `-----END ${label}-----`,
    "",
  ].join("\n");
}

/**
 * A key and a certificate for `localhost` that the key signs itself, made in
 * memory: an X.509 version 1 certificate over a P-256 key.
 *
 * @returns {{ key: string, cert: string }} Both as PEM.
 */
function selfSignedCertificate() {
  const { privateKey, publicKey } = generateKeyPairSync("ec", {
    namedCurve: "P-256",
  });
  const algorithm = der(TAG.sequence, der(TAG.objectId, ECDSA_SHA256));
  const name = der(
    TAG.sequence,
    der(
      TAG.set,
      der(
        TAG.sequence,
        der(TAG.objectId, COMMON_NAME),
        der(TAG.utf8String, "localhost")
      )
    )
  );
  const from = new Date();
  // A positive serial: the first byte's high bit is clear.
  const serial = [1, ...randomBytes(8)];
  const body = der(
    TAG.sequence,
    der(TAG.integer, serial),
    algorithm,
    name,
    der(
      TAG.sequence,
      utcTime(from),
      utcTime(new Date(from.getTime() + CERTIFICATE_MS))
    ),
    name,
    publicKey.export({ type: "spki", format: "der" })
  );
  const signature = sign("sha256", body, privateKey);
  // A bit string starts with how many bits of its last byte are unused.
  const certificate = der(
    TAG.sequence,
    body,
    algorithm,
    der(TAG.bitString, [0], signature)
  );
  return {
    key: privateKey.export({ type: "pkcs8", format: "pem" }).toString(),
    cert: pem("CERTIFICATE", certificate),
  };
}

/**
 * Serve `directory` over HTTP/2 on `https://localhost:<port>`.
 *
 * @param {object} options
 * @param {string} options.directory The built site.
 * @param {number} [options.port] The port; 0 takes any free one.
 * @returns {Promise<{ origin: string, close: () => Promise<void> }>} The
 *   origin to open, and the call that stops the server.
 */
export async function serveSiteOverHttp2({ directory, port = 0 }) {
  const server = createSecureServer(
    { ...selfSignedCertificate(), allowHTTP1: true },
    (req, res) => {
      const path = requestPath(req.url ?? "/");
      const file = path === null ? null : fileWithin(directory, path);
      if (file) sendFile(res, file);
      else sendNotFound(res);
    }
  );
  // These two events report one client's connection: a browser that resets
  // its streams as it navigates away, or one that refuses the handshake
  // because nobody told it to accept the certificate. Either ends that
  // connection, which Node has already closed, and never the server; the
  // client is where the failure shows, as a navigation that did not load.
  const endConnection = (error, socket) => {
    if (!isClientAbort(error)) socket?.destroy?.();
  };
  server.on("sessionError", endConnection);
  server.on("tlsClientError", endConnection);
  await new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(port, "localhost", () => {
      server.off("error", reject);
      resolve();
    });
  });
  const address = server.address();
  if (address === null || typeof address === "string") {
    throw new Error(`the HTTP/2 server for ${directory} has no port`);
  }
  const sessions = new Set();
  server.on("session", (session) => {
    sessions.add(session);
    session.on("close", () => sessions.delete(session));
  });
  return {
    origin: `https://localhost:${address.port}`,
    close: () =>
      new Promise((resolve, reject) => {
        for (const session of sessions) session.destroy();
        server.close((error) => {
          if (error) reject(error);
          else resolve();
        });
      }),
  };
}
