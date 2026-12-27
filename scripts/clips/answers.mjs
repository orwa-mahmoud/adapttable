/**
 * The answers the AI clips show: recorded once from a model, checked, saved
 * as text, and replayed for every kit.
 *
 * The example backend (`examples/ai-http-backend.ts`) takes its model call as
 * an argument: a function that receives the system and user text and returns
 * one JSON document, handing over fragments of it as they arrive. The answers
 * are saved and replayed at that level, so the backend still makes the call
 * ids, the pins and the stream events fresh for each table, and the public
 * example is used as it is.
 *
 * A question may take several phases: the model looks a row up, the table
 * answers, the model acts. Each phase is one saved document.
 */
import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

import { textProblems } from "./checks.mjs";

/** The saved answers, committed as text. */
export const ANSWERS_PATH = fileURLToPath(
  new URL("./ai-answers.json", import.meta.url)
);

/** The shape version of the saved answers. */
export const ANSWERS_VERSION = 1;

/**
 * What the AI clip asks when a model's saved answers are replayed: a change
 * of the view, then an edit that waits for approval.
 */
export const AI_QUESTIONS = Object.freeze({
  view: "Show only the Platform team, highest salary first.",
  edit: "Raise Priya Nair's salary to 185.",
});

/** What the AI clip asks of the demo's own script, which knows these lines. */
export const SCRIPTED_QUESTIONS = Object.freeze({
  view: "Sort by salary, highest first.",
  edit: "Raise Priya Nair's salary to 185.",
});

/** The longest wait before a replayed answer starts, in milliseconds. */
export const REPLAY_FIRST_MS = 700;

/** The longest wait between two replayed fragments, in milliseconds. */
export const REPLAY_GAP_MS = 80;

/**
 * How the AI clips get their answers in this run.
 *
 * `auto` replays saved answers when there are any; without them it records
 * them when the Claude CLI is signed in, and otherwise lets the demo's own
 * script answer. A dry run never asks a model.
 *
 * @param {string} asked `auto`, `replay`, `record` or `scripted`.
 * @param {{ hasAnswers: boolean, signedIn: () => boolean, dryRun: boolean }} state
 * @returns {"replay" | "record" | "scripted"}
 */
export function aiModeFor(asked, { hasAnswers, signedIn, dryRun }) {
  if (asked === "scripted") return "scripted";
  if (asked === "replay") {
    if (hasAnswers) return "replay";
    throw new Error(
      "--ai replay needs saved answers, and there are none: record them with --ai record"
    );
  }
  if (asked === "record") {
    if (dryRun) {
      throw new Error("--ai record asks a model, and a dry run asks none");
    }
    if (signedIn()) return "record";
    throw new Error(
      "--ai record needs the Claude CLI signed in: run `claude auth login`"
    );
  }
  if (hasAnswers) return "replay";
  return !dryRun && signedIn() ? "record" : "scripted";
}

/**
 * @typedef {object} AnswerFragment
 * @property {number} at Milliseconds after the question was asked.
 * @property {string} text A piece of the JSON document.
 */

/**
 * @typedef {object} SavedAnswer
 * @property {string} message The question, as the reader typed it.
 * @property {{ fragments: AnswerFragment[] }[]} phases One document for each
 *   phase of the turn.
 */

/**
 * @typedef {object} SavedAnswers
 * @property {number} version
 * @property {string} model The model that answered.
 * @property {SavedAnswer[]} answers
 */

/**
 * Read the saved answers.
 *
 * @param {string} [path]
 * @returns {SavedAnswers | null} `null` when none are saved yet.
 */
export function readAnswers(path = ANSWERS_PATH) {
  if (!existsSync(path)) return null;
  const saved = JSON.parse(readFileSync(path, "utf8"));
  const valid =
    saved?.version === ANSWERS_VERSION &&
    Array.isArray(saved.answers) &&
    saved.answers.every(
      (answer) =>
        typeof answer?.message === "string" &&
        Array.isArray(answer.phases) &&
        answer.phases.every(
          (phase) =>
            Array.isArray(phase?.fragments) &&
            phase.fragments.every(
              (fragment) =>
                typeof fragment?.at === "number" &&
                typeof fragment.text === "string"
            )
        )
    );
  if (!valid) {
    throw new Error(
      `${path} is not a file of saved answers of version ${String(ANSWERS_VERSION)}`
    );
  }
  return saved;
}

/** The saved answers as the committed file holds them, before formatting. */
export const answersText = (saved) => `${JSON.stringify(saved, null, 2)}\n`;

/** The JSON document a phase's fragments add up to. */
export const documentOf = (phase) =>
  phase.fragments.map((fragment) => fragment.text).join("");

/**
 * The saved answer a prompt belongs to. The backend's prompt opens with the
 * reader's message; a later phase adds the table's results under it.
 *
 * @param {readonly SavedAnswer[]} answers
 * @param {string} user The prompt the backend built.
 * @returns {SavedAnswer | undefined}
 */
export function findAnswer(answers, user) {
  return answers
    .filter(
      (answer) =>
        user.trim() === answer.message || user.startsWith(`${answer.message}\n`)
    )
    .sort((a, b) => b.message.length - a.message.length)[0];
}

/** Whether a prompt opens a question, with no result of an earlier phase. */
export const isFirstPhase = (message, user) => user.trim() === message;

/**
 * How long to wait before each fragment of a replayed phase, so the answer
 * arrives at a steady pace whatever the model's own speed was.
 *
 * @param {readonly AnswerFragment[]} fragments
 * @param {{ firstMs?: number, gapMs?: number }} [limits]
 * @returns {number[]} Milliseconds, one for each fragment.
 */
export function replayWaits(
  fragments,
  { firstMs = REPLAY_FIRST_MS, gapMs = REPLAY_GAP_MS } = {}
) {
  return fragments.map((fragment, index) => {
    if (index === 0) return Math.min(Math.max(fragment.at, 0), firstMs);
    return Math.min(Math.max(fragment.at - fragments[index - 1].at, 0), gapMs);
  });
}

/** A bounded, single-line look at a prompt, for an error. */
const excerpt = (text, limit = 120) => {
  const flat = text.replace(/\s+/g, " ").trim();
  return flat.length > limit ? `${flat.slice(0, limit)}…` : flat;
};

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * The model call that replays saved answers.
 *
 * One table asks at a time: the phases of a question are served in the order
 * they were saved, and a question's first prompt starts it again. A prompt
 * with no saved answer throws, so a changed question never falls through to
 * a live model.
 *
 * @param {SavedAnswers} saved
 * @param {{ sleep?: (ms: number) => Promise<void>, firstMs?: number, gapMs?: number }} [options]
 * @returns {(args: { user: string, signal?: AbortSignal }, onDelta?: (chunk: string) => void) => Promise<string>}
 */
export function replayComplete(saved, { sleep = wait, ...limits } = {}) {
  /** @type {Map<string, number>} The next phase of each question. */
  const next = new Map();
  return async ({ user, signal }, onDelta) => {
    const answer = findAnswer(saved.answers, user);
    if (!answer) {
      const questions = saved.answers.map((entry) => entry.message).join(" | ");
      throw new Error(
        `No saved answer for "${excerpt(user)}". The saved questions are: ${questions}. Record the answers again with --ai record.`
      );
    }
    const first = isFirstPhase(answer.message, user);
    const index = first ? 0 : next.get(answer.message);
    if (index === undefined) {
      throw new Error(
        `A later phase of "${answer.message}" arrived before the question itself`
      );
    }
    const phase = answer.phases[index];
    if (!phase) {
      throw new Error(
        `"${answer.message}" has ${String(answer.phases.length)} saved phases and the table asked for phase ${String(index + 1)}. Record the answers again with --ai record.`
      );
    }
    next.set(answer.message, index + 1);
    const waits = replayWaits(phase.fragments, limits);
    for (const [at, fragment] of phase.fragments.entries()) {
      await sleep(waits[at]);
      if (signal?.aborted) break;
      onDelta?.(fragment.text);
    }
    return documentOf(phase);
  };
}

/**
 * The capability keys a system prompt offers: one line for each, and the
 * list of the ones whose guide is not included.
 *
 * @param {string} system
 * @returns {Set<string>}
 */
export function capabilityKeys(system) {
  const keys = new Set();
  for (const match of system.matchAll(/^- ([\w.-]+):/gm)) keys.add(match[1]);
  const deferred = /^Guides not included here: (.+?)\. Ask for one/m.exec(
    system
  );
  for (const key of deferred?.[1].split(",") ?? []) keys.add(key.trim());
  return keys;
}

/** The two tools the example backend answers besides the capabilities. */
const BACKEND_TOOLS = ["describe", "read"];

/** The JSON object a model wrote, or an error that says what it wrote. */
function parseDocument(raw) {
  if (raw.includes("```")) {
    throw new Error("The answer is wrapped in a code fence, not plain JSON");
  }
  let body;
  try {
    body = JSON.parse(raw);
  } catch (error) {
    throw new Error(`The answer is not JSON: ${excerpt(raw)}`, {
      cause: error,
    });
  }
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    throw new Error(`The answer is not a JSON object: ${excerpt(raw)}`);
  }
  return body;
}

/** Refuse a call the table does not offer, or one bound to a single table. */
function checkCall(call, known, raw) {
  const name = call?.name;
  if (typeof name !== "string") {
    throw new Error(`The answer has a call with no name: ${excerpt(raw)}`);
  }
  if (!BACKEND_TOOLS.includes(name) && !known.has(name)) {
    throw new Error(
      `The answer calls "${name}", which the table does not offer`
    );
  }
  if ("expectedRevision" in call) {
    throw new Error(
      `The call to "${name}" names a revision, which belongs to one table and not to every kit`
    );
  }
}

/** Every key and every text of a document, one to a line. */
function wordsOf(value) {
  if (typeof value === "string") return value;
  if (!value || typeof value !== "object") return "";
  return Object.entries(value)
    .flatMap(([key, held]) => [key, wordsOf(held)])
    .join("\n");
}

/**
 * Refuse text a clip must not show, and text that names the account or the
 * computer that recorded it. The document is read as its words, where no
 * escape of the JSON hides one, and as it is written, which is what is saved.
 */
function checkPrivate(raw, body, forbidden) {
  const words = wordsOf(body);
  const [problem] = textProblems(words);
  if (problem !== undefined) {
    throw new Error(`The answer must not be saved: ${problem}`);
  }
  const lower = `${raw}\n${words}`.toLowerCase();
  const word = forbidden.find(
    (entry) => entry !== "" && lower.includes(entry.toLowerCase())
  );
  if (word !== undefined) {
    throw new Error(`The answer contains "${word}", which must not be saved`);
  }
}

/**
 * Check one answer before it is saved, and throw with the reason when it
 * must not be: every kit replays it, and it is committed.
 *
 * @param {string} raw The document the model wrote.
 * @param {{ system: string, forbidden?: readonly string[] }} context The
 *   system prompt the model was given, and words that must not appear, such
 *   as the name of the account that recorded.
 * @returns {{ text?: unknown, toolCalls?: unknown[] }} The parsed document.
 */
export function checkAnswer(raw, { system, forbidden = [] }) {
  const body = parseDocument(raw);
  if (body.askUser !== undefined && body.askUser !== null) {
    throw new Error(
      "The answer asks the reader a question, which a replay cannot answer"
    );
  }
  const known = capabilityKeys(system);
  const calls = Array.isArray(body.toolCalls) ? body.toolCalls : [];
  for (const call of calls) checkCall(call, known, raw);
  checkPrivate(raw, body, forbidden);
  return body;
}

/**
 * The text a model is asked: what was said before, then the prompt.
 *
 * @param {string} user
 * @param {readonly { role: "user" | "assistant", text: string }[]} history
 * @returns {string}
 */
export function promptWithHistory(user, history) {
  if (history.length === 0) return user;
  const earlier = history.map((line) =>
    line.role === "user"
      ? `Earlier, the reader said: ${line.text}`
      : `Earlier, you answered: ${line.text}`
  );
  return `${earlier.join("\n")}\n\n${user}`;
}

/** How often a question is asked again when its answer cannot be saved. */
const ASK_AGAIN = 3;

/**
 * The model call that asks a model and saves what it answers.
 *
 * Only the clip's own questions are recorded; anything else throws. A
 * question's first prompt starts its answer again, and each later phase is
 * added to it. Every answer is checked before it is kept.
 *
 * @param {object} options
 * @param {SavedAnswers} options.saved The answers so far; changed in place.
 * @param {readonly string[]} options.questions The questions to record.
 * @param {(args: { system: string, user: string, signal?: AbortSignal }, onDelta: (chunk: string) => void) => Promise<string>} options.ask
 *   Asks the model and returns the whole document.
 * @param {(saved: SavedAnswers) => void | Promise<void>} options.save Called
 *   after each phase.
 * @param {readonly string[]} [options.forbidden]
 * @param {() => number} [options.now] The clock, in milliseconds.
 * @param {(reason: string) => void} [options.onRefused] Hears why an answer
 *   could not be saved.
 * @returns {(args: { system: string, user: string, history: readonly { role: "user" | "assistant", text: string }[], signal?: AbortSignal }, onDelta?: (chunk: string) => void) => Promise<string>}
 */
export function recordComplete({
  saved,
  questions,
  ask,
  save,
  forbidden = [],
  now = () => performance.now(),
  onRefused = () => undefined,
}) {
  /**
   * Ask until the answer is one that can be saved. A model now and then writes
   * a line beside the document: it is asked again, and told what was wrong.
   */
  async function askForDocument(question) {
    let prompt = question;
    for (let left = ASK_AGAIN; ; left -= 1) {
      const started = now();
      /** @type {AnswerFragment[]} */
      const fragments = [];
      const raw = await ask(prompt, (text) => {
        fragments.push({ at: Math.round(now() - started), text });
      });
      try {
        checkAnswer(raw, { system: prompt.system, forbidden });
        return { raw, fragments, started };
      } catch (refusal) {
        onRefused(refusal.message);
        if (left === 0) throw refusal;
        prompt = {
          ...question,
          user: `${question.user}\n\nAn earlier answer could not be used: ${refusal.message}\nAnswer with the JSON document alone, and nothing before or after it.`,
        };
      }
    }
  }

  return async ({ system, user, history, signal }, onDelta) => {
    const message = questions.find(
      (question) =>
        isFirstPhase(question, user) || user.startsWith(`${question}\n`)
    );
    if (message === undefined) {
      throw new Error(
        `Only the clip's questions are recorded, and "${excerpt(user)}" is not one of them`
      );
    }
    const prompt = { system, user: promptWithHistory(user, history), signal };
    const { raw, fragments, started } = await askForDocument(prompt);
    for (const { text } of fragments) onDelta?.(text);
    // The whole document is what the backend parses. Where the pieces do not
    // add up to it, the document is kept as one piece.
    const whole = fragments.map((fragment) => fragment.text).join("") === raw;
    const phase = {
      fragments: whole
        ? fragments
        : [{ at: Math.round(now() - started), text: raw }],
    };
    const existing = saved.answers.find((answer) => answer.message === message);
    if (isFirstPhase(message, user)) {
      if (existing) existing.phases = [phase];
      else saved.answers.push({ message, phases: [phase] });
    } else if (existing) existing.phases.push(phase);
    else {
      throw new Error(
        `A later phase of "${message}" arrived before the question itself`
      );
    }
    await save(saved);
    return raw;
  };
}

/**
 * The arguments that make the Claude CLI answer one prompt from standard
 * input as a stream, with no tools, no session and none of the account's own
 * instructions, skills, hooks or servers.
 *
 * @param {{ systemFile: string, model: string }} options
 * @returns {string[]}
 */
export function claudeArgs({ systemFile, model }) {
  return [
    "--print",
    "--safe-mode",
    "--tools",
    "",
    "--strict-mcp-config",
    "--disable-slash-commands",
    "--no-session-persistence",
    "--system-prompt-file",
    systemFile,
    "--model",
    model,
    "--output-format",
    "stream-json",
    "--verbose",
    "--include-partial-messages",
  ];
}

/**
 * The environment the Claude CLI is started in. An API key or a token in the
 * environment would be used, and billed, in place of the signed-in account,
 * so neither is passed on; and no instruction or memory file is read.
 *
 * @param {NodeJS.ProcessEnv} env
 * @returns {NodeJS.ProcessEnv}
 */
export function cliEnvironment(env) {
  const rest = { ...env };
  delete rest.ANTHROPIC_API_KEY;
  delete rest.ANTHROPIC_AUTH_TOKEN;
  return {
    ...rest,
    CLAUDE_CODE_DISABLE_CLAUDE_MDS: "1",
    CLAUDE_CODE_DISABLE_AUTO_MEMORY: "1",
  };
}

/**
 * What one line of the CLI's stream carries.
 *
 * @param {string} line One JSON object, as `--output-format stream-json`
 *   prints it.
 * @returns {{ delta: string } | { result: string, isError: boolean } | null}
 *   A piece of the answer, the final result, or `null` for any other line.
 */
export function readStreamLine(line) {
  const trimmed = line.trim();
  if (trimmed === "") return null;
  let event;
  try {
    event = JSON.parse(trimmed);
  } catch {
    // A line that is not JSON is the CLI's own notice, not part of the answer.
    return null;
  }
  if (event?.type === "stream_event") {
    const delta = event.event?.delta;
    if (
      event.event?.type === "content_block_delta" &&
      delta?.type === "text_delta" &&
      typeof delta.text === "string"
    ) {
      return { delta: delta.text };
    }
    return null;
  }
  if (event?.type === "result") {
    return {
      result: typeof event.result === "string" ? event.result : "",
      // `subtype` reads "success" even after a failed sign-in.
      isError: event.is_error === true,
    };
  }
  return null;
}
