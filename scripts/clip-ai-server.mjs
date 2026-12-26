#!/usr/bin/env node
/**
 * The backend the AI clips talk to: the repository's example AI backend,
 * with the model call swapped for saved answers.
 *
 *   node --experimental-strip-types scripts/clip-ai-server.mjs --mode replay --port 8787
 *   node --experimental-strip-types scripts/clip-ai-server.mjs --mode record --port 8787
 *
 * `replay` answers from `scripts/clips/ai-answers.json` and never calls a
 * model. `record` asks the Claude CLI, signed in on the developer's laptop,
 * with no tools and no API key, checks each answer and saves it to that
 * file. `scripts/record-clips.mjs` starts this server; it is not part of the
 * public example, which keeps its providers.
 *
 * The example is TypeScript that Node runs with its types stripped, and it
 * imports the built `@adapttable/ai`.
 */
import { spawn } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { homedir, hostname, tmpdir, userInfo } from "node:os";
import { basename, join } from "node:path";
import { createInterface } from "node:readline";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";

import {
  AI_QUESTIONS,
  ANSWERS_PATH,
  ANSWERS_VERSION,
  answersText,
  claudeArgs,
  cliEnvironment,
  readAnswers,
  readStreamLine,
  recordComplete,
  replayComplete,
} from "./clips/answers.mjs";
import { CLAUDE, findTool } from "./clips/binaries.mjs";
import { formatLikeRepo } from "./format-like-repo.mjs";

/** The line the recorder waits for before it opens a page. */
export const READY_LINE = "clip AI server ready";

const EXAMPLE = new URL("../examples/ai-http-backend.ts", import.meta.url);

/** Each model call under way: its process, and the folder made for it. */
const asking = new Set();

/** End the server, and every model call it started with what it left. */
function quit() {
  for (const { child, folder } of asking) {
    child.kill();
    rmSync(folder, { recursive: true, force: true });
  }
  process.exit(0);
}

/**
 * Ask the Claude CLI one prompt and hand over the answer as it arrives.
 *
 * It runs in an empty temporary folder, so no project file is in reach.
 *
 * @param {{ binary: string, model: string }} cli
 * @param {{ system: string, user: string, signal?: AbortSignal }} prompt
 * @param {(chunk: string) => void} onDelta
 * @returns {Promise<string>} The whole answer.
 */
function askClaude({ binary, model }, { system, user, signal }, onDelta) {
  const folder = mkdtempSync(join(tmpdir(), "adapttable-clip-ai-"));
  const systemFile = join(folder, "system.txt");
  writeFileSync(systemFile, system);
  return new Promise((resolve, reject) => {
    const child = spawn(binary, claudeArgs({ systemFile, model }), {
      cwd: folder,
      env: cliEnvironment(process.env),
      stdio: ["pipe", "pipe", "pipe"],
      signal,
    });
    const call = { child, folder };
    asking.add(call);
    const done = () => {
      asking.delete(call);
      rmSync(folder, { recursive: true, force: true });
    };
    let pieces = "";
    let result;
    let notices = "";
    child.stderr.on("data", (chunk) => {
      notices = (notices + String(chunk)).slice(-2000);
    });
    createInterface({ input: child.stdout }).on("line", (line) => {
      const read = readStreamLine(line);
      if (!read) return;
      if ("delta" in read) {
        pieces += read.delta;
        onDelta(read.delta);
      } else result = read;
    });
    child.on("error", (error) => {
      done();
      reject(
        new Error(`Could not run ${binary}: ${error.message}`, { cause: error })
      );
    });
    child.on("close", (code) => {
      done();
      if (code !== 0 || !result || result.isError) {
        reject(
          new Error(
            `${binary} did not answer (exit ${String(code)}): ${result?.result || notices.trim() || "no result line"}`
          )
        );
        return;
      }
      resolve(result.result || pieces);
    });
    child.stdin.end(user);
  });
}

/** The words an answer must not hold: who recorded it, and where. */
function forbiddenWords() {
  const words = [homedir(), basename(homedir()), hostname()];
  try {
    words.push(userInfo().username);
  } catch (error) {
    // An account with no entry in the user database has no name to leak.
    if (error?.code !== "ERR_SYSTEM_ERROR") throw error;
  }
  return [...new Set(words.filter((word) => word.length >= 3))];
}

/**
 * The model call of one mode.
 *
 * @param {{ mode: string, answers: string, model: string }} options
 * @returns {Function}
 */
function completeFor({ mode, answers, model }) {
  if (mode === "replay") {
    const saved = readAnswers(answers);
    if (!saved) {
      throw new Error(
        `${answers} does not exist: record the answers first with --ai record`
      );
    }
    return replayComplete(saved);
  }
  const claude = findTool(CLAUDE);
  const saved = { version: ANSWERS_VERSION, model, answers: [] };
  return recordComplete({
    saved,
    questions: Object.values(AI_QUESTIONS),
    forbidden: forbiddenWords(),
    ask: (prompt, onDelta) =>
      askClaude({ binary: claude, model }, prompt, onDelta),
    onRefused: (reason) => {
      console.error(`Asked again: ${reason}`);
    },
    save: async (next) => {
      writeFileSync(answers, await formatLikeRepo(answers, answersText(next)));
    },
  });
}

async function main() {
  const { values } = parseArgs({
    options: {
      mode: { type: "string" },
      port: { type: "string", default: "8787" },
      answers: { type: "string", default: ANSWERS_PATH },
      origin: { type: "string", multiple: true },
      model: {
        type: "string",
        default: process.env.CLIPS_AI_MODEL ?? "opus",
      },
    },
    strict: true,
  });
  if (values.mode !== "replay" && values.mode !== "record") {
    throw new Error(`--mode is replay or record, got "${String(values.mode)}"`);
  }
  const port = Number(values.port);
  if (!Number.isInteger(port) || port < 1 || port > 65_535) {
    throw new Error(`--port is a port number, got "${values.port}"`);
  }
  const complete = completeFor(values);

  // The example reads these when a request arrives. The page is served from
  // another origin than this server, and the server binds the loopback
  // address only, so it asks for no token whatever an env file says.
  if (values.origin?.length) {
    process.env.AGENT_ALLOWED_ORIGINS = values.origin.join(",");
  }
  let example;
  try {
    example = await import(EXAMPLE.href);
  } catch (error) {
    throw new Error(
      `Could not load ${fileURLToPath(EXAMPLE)}. It needs the built AI package: pnpm --filter @adapttable/ai build`,
      { cause: error }
    );
  }
  process.env.AGENT_HTTP_TOKEN = "";

  const server = createServer((req, res) => {
    example.handleExampleHttp(req, res, complete).catch((error) => {
      console.error(error);
      if (!res.headersSent) res.writeHead(500);
      res.end();
    });
  });
  server.listen(port, "127.0.0.1", () => {
    console.log(
      `${READY_LINE} on http://127.0.0.1:${String(port)} (${values.mode})`
    );
  });
  // The recorder ends the server when its pages are played; a page may
  // still hold a connection open, so the process ends without waiting. The
  // channel to the recorder closes however the recorder ends.
  for (const signal of ["SIGINT", "SIGTERM", "SIGHUP"]) {
    process.on(signal, quit);
  }
  process.on("disconnect", quit);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  main().catch((error) => {
    console.error(error);
    process.exit(1);
  });
}
