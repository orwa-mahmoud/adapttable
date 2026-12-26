import assert from "node:assert/strict";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, it } from "node:test";

import {
  AI_QUESTIONS,
  aiModeFor,
  ANSWERS_VERSION,
  answersText,
  capabilityKeys,
  checkAnswer,
  claudeArgs,
  cliEnvironment,
  documentOf,
  findAnswer,
  promptWithHistory,
  readAnswers,
  readStreamLine,
  recordComplete,
  replayComplete,
  replayWaits,
} from "./clips/answers.mjs";

/** A system prompt in the shape the AI package writes one. */
const SYSTEM = [
  "You operate a data table for a reader.",
  "",
  "Capabilities:",
  '- view.setFilters: Replace the filters\n  arguments: {"type":"object"}',
  "- view.setSortLevels: Sort by one or more columns (arguments not included — call describe for them)",
  "Guides not included here: rows.update, rows.resolve. Ask for one with the describe tool before using it.",
  "Filters:",
  "- team (set) operators: in; default in",
].join("\n");

const VIEW = AI_QUESTIONS.view;
const EDIT = AI_QUESTIONS.edit;

const viewAnswer = JSON.stringify({
  text: "Showing the Platform team, highest salary first.",
  toolCalls: [
    { name: "view.setFilters", args: { filters: { team: ["Core"] } } },
    {
      name: "view.setSortLevels",
      args: { levels: [{ key: "salary", dir: "desc" }] },
    },
  ],
});
const lookUp = JSON.stringify({
  text: "Looking Priya up.",
  toolCalls: [{ name: "rows.resolve", args: { query: "Priya Nair" } }],
});
const raise = JSON.stringify({
  text: "Raising the salary to 185.",
  toolCalls: [
    { name: "rows.update", args: { id: "7", patch: { salary: 185 } } },
  ],
});

/** A phase whose fragments are the document cut in two. */
const phaseOf = (document, at = [400, 900]) => ({
  fragments: [
    { at: at[0], text: document.slice(0, 20) },
    { at: at[1], text: document.slice(20) },
  ],
});

const saved = () => ({
  version: ANSWERS_VERSION,
  model: "sonnet",
  answers: [
    { message: VIEW, phases: [phaseOf(viewAnswer)] },
    { message: EDIT, phases: [phaseOf(lookUp), phaseOf(raise)] },
  ],
});

/** What the backend's prompt is after the table answered a lookup. */
const afterLookup = `${EDIT}\n\nTool results:\n\n[{"id":"t:0:0","result":{"rows":[{"id":"7"}]}}]`;

describe("choosing where the AI answers come from", () => {
  const state = (hasAnswers, signedIn, dryRun = false) => ({
    hasAnswers,
    signedIn: () => signedIn,
    dryRun,
  });

  it("replays saved answers whenever there are some", () => {
    assert.equal(aiModeFor("auto", state(true, false)), "replay");
    assert.equal(aiModeFor("replay", state(true, false)), "replay");
  });

  it("records once when signed in, and falls back to the script when not", () => {
    assert.equal(aiModeFor("auto", state(false, true)), "record");
    assert.equal(aiModeFor("auto", state(false, false)), "scripted");
    assert.equal(aiModeFor("scripted", state(true, true)), "scripted");
  });

  it("never asks a model in a dry run", () => {
    assert.equal(aiModeFor("auto", state(false, true, true)), "scripted");
    assert.throws(
      () => aiModeFor("record", state(false, true, true)),
      /dry run/
    );
  });

  it("refuses a mode it cannot deliver", () => {
    assert.throws(() => aiModeFor("replay", state(false, true)), /--ai record/);
    assert.throws(
      () => aiModeFor("record", state(false, false)),
      /claude auth login/
    );
  });
});

describe("the saved answers file", () => {
  it("reads back what was written, and nothing when there is no file", (t) => {
    const folder = mkdtempSync(join(tmpdir(), "clip-answers-"));
    t.after(() => rmSync(folder, { recursive: true, force: true }));
    const path = join(folder, "ai-answers.json");
    assert.equal(readAnswers(path), null);
    writeFileSync(path, answersText(saved()));
    assert.deepEqual(readAnswers(path), saved());
  });

  it("refuses a file of another shape", (t) => {
    const folder = mkdtempSync(join(tmpdir(), "clip-answers-"));
    t.after(() => rmSync(folder, { recursive: true, force: true }));
    const path = join(folder, "ai-answers.json");
    writeFileSync(path, JSON.stringify([{ message: VIEW, phases: [] }]));
    assert.throws(() => readAnswers(path), /not a file of saved answers/);
    writeFileSync(
      path,
      JSON.stringify({
        version: ANSWERS_VERSION,
        answers: [{ message: VIEW, phases: [{ fragments: [{ text: "{" }] }] }],
      })
    );
    assert.throws(() => readAnswers(path), /not a file of saved answers/);
  });
});

describe("replaying saved answers", () => {
  const instantly = { sleep: () => Promise.resolve() };

  it("finds the answer a prompt belongs to, whatever follows the message", () => {
    const { answers } = saved();
    assert.equal(findAnswer(answers, VIEW).message, VIEW);
    assert.equal(findAnswer(answers, afterLookup).message, EDIT);
    assert.equal(findAnswer(answers, `${VIEW} And export it.`), undefined);
    assert.equal(findAnswer(answers, "Delete everything."), undefined);
  });

  it("hands a phase over piece by piece and returns the whole document", async () => {
    const complete = replayComplete(saved(), instantly);
    const pieces = [];
    const whole = await complete({ user: VIEW }, (piece) => pieces.push(piece));
    assert.equal(whole, viewAnswer);
    assert.equal(pieces.join(""), viewAnswer);
    assert.equal(pieces.length, 2);
    // Without a listener the answer is the same.
    assert.equal(await complete({ user: VIEW }), viewAnswer);
  });

  it("serves the phases of a question in order, and starts over on the question", async () => {
    const complete = replayComplete(saved(), instantly);
    assert.equal(await complete({ user: EDIT }), lookUp);
    assert.equal(await complete({ user: afterLookup }), raise);
    // The next kit asks the same question on a fresh page.
    assert.equal(await complete({ user: EDIT }), lookUp);
    assert.equal(await complete({ user: afterLookup }), raise);
  });

  it("never falls through to a live model", async () => {
    const complete = replayComplete(saved(), instantly);
    await assert.rejects(
      complete({ user: "Delete everything." }),
      /No saved answer for "Delete everything\."/
    );
    await assert.rejects(
      complete({ user: afterLookup }),
      /arrived before the question itself/
    );
    await complete({ user: VIEW });
    await assert.rejects(
      complete({ user: `${VIEW}\n\nTool results:\n\n[]` }),
      /has 1 saved phases and the table asked for phase 2/
    );
  });

  it("stops handing pieces over when the reader cancels", async () => {
    const controller = new AbortController();
    const complete = replayComplete(saved(), instantly);
    const pieces = [];
    await complete({ user: VIEW, signal: controller.signal }, (piece) => {
      pieces.push(piece);
      controller.abort();
    });
    assert.equal(pieces.length, 1);
  });

  it("paces a replay: a short first wait and short gaps, whatever the model took", () => {
    const fragments = [
      { at: 4200, text: "a" },
      { at: 4230, text: "b" },
      { at: 6000, text: "c" },
      { at: 5990, text: "d" },
    ];
    assert.deepEqual(replayWaits(fragments), [700, 30, 80, 0]);
    assert.deepEqual(
      replayWaits(fragments, { firstMs: 100, gapMs: 10 }),
      [100, 10, 10, 0]
    );
    assert.deepEqual(replayWaits([{ at: 120, text: "a" }]), [120]);
  });

  it("waits those times between the pieces", async () => {
    const waited = [];
    const complete = replayComplete(saved(), {
      sleep: (ms) => {
        waited.push(ms);
        return Promise.resolve();
      },
    });
    await complete({ user: VIEW });
    assert.deepEqual(waited, [400, 80]);
  });
});

describe("checking an answer before it is saved", () => {
  const context = { system: SYSTEM, forbidden: ["someuser"] };

  it("reads the capabilities a system prompt offers", () => {
    assert.deepEqual([...capabilityKeys(SYSTEM)].sort(), [
      "rows.resolve",
      "rows.update",
      "view.setFilters",
      "view.setSortLevels",
    ]);
  });

  it("accepts calls the table offers and the backend's own two tools", () => {
    assert.deepEqual(checkAnswer(viewAnswer, context), JSON.parse(viewAnswer));
    const lookup = JSON.stringify({
      text: "Checking.",
      toolCalls: [{ name: "describe", args: { keys: ["rows.update"] } }],
    });
    assert.equal(checkAnswer(lookup, context).text, "Checking.");
    assert.equal(checkAnswer('{"text":"Done."}', context).text, "Done.");
  });

  it("refuses what a replay on every kit cannot use", () => {
    const answer = (body) => JSON.stringify({ text: "Ok.", ...body });
    assert.throws(
      () => checkAnswer("```json\n" + viewAnswer + "\n```", context),
      /code fence/
    );
    assert.throws(() => checkAnswer("Sure! Sorting now.", context), /not JSON/);
    assert.throws(() => checkAnswer("[1]", context), /not a JSON object/);
    assert.throws(
      () =>
        checkAnswer(
          answer({ toolCalls: [{ name: "rows.delete", args: {} }] }),
          context
        ),
      /calls "rows\.delete", which the table does not offer/
    );
    assert.throws(
      () => checkAnswer(answer({ toolCalls: [{ args: {} }] }), context),
      /no name/
    );
    assert.throws(
      () =>
        checkAnswer(
          answer({
            toolCalls: [{ name: "rows.update", args: {}, expectedRevision: 4 }],
          }),
          context
        ),
      /names a revision/
    );
    assert.throws(
      () =>
        checkAnswer(
          answer({ askUser: { id: "q1", question: "Which?" } }),
          context
        ),
      /asks the reader a question/
    );
  });

  it("refuses what must not be committed", () => {
    assert.throws(
      () =>
        checkAnswer('{"text":"Saved to /Users/someone/table.csv"}', context),
      /home folder/
    );
    assert.throws(
      () => checkAnswer('{"text":"Hello SomeUser."}', context),
      /contains "someuser"/
    );
    // An escape of the JSON hides nothing.
    assert.throws(
      () => checkAnswer(String.raw`{"text":"In \/Users\/someone"}`, context),
      /home folder/
    );
    assert.throws(
      () => checkAnswer(String.raw`{"text":"Hello \u0073omeuser."}`, context),
      /contains "someuser"/
    );
    assert.throws(
      () => checkAnswer('{"text":"Sent to ada@company.test."}', context),
      /ada@company\.test/
    );
    const demo = '{"text":"Sent to ada@example.com."}';
    assert.deepEqual(checkAnswer(demo, context), JSON.parse(demo));
    // An empty word forbids nothing.
    assert.equal(
      checkAnswer('{"text":"Done."}', { system: SYSTEM, forbidden: [""] }).text,
      "Done."
    );
  });
});

describe("recording answers from a model", () => {
  /** A model that answers each prompt with the next document, in two pieces. */
  function recorder(documents, extra = {}) {
    const store = { version: ANSWERS_VERSION, model: "sonnet", answers: [] };
    const asked = [];
    const saves = [];
    let time = 0;
    const complete = recordComplete({
      saved: store,
      questions: Object.values(AI_QUESTIONS),
      now: () => time,
      save: (next) => {
        saves.push(structuredClone(next));
      },
      ask: (prompt, onDelta) => {
        asked.push(prompt);
        const document = documents.shift();
        time += 400;
        onDelta(document.slice(0, 20));
        time += 500;
        onDelta(document.slice(20));
        return Promise.resolve(document);
      },
      ...extra,
    });
    return { complete, store, asked, saves };
  }
  const turn = (user, history = []) => ({ system: SYSTEM, user, history });

  it("saves each phase of a question with the time of each piece", async () => {
    const { complete, store, saves } = recorder([viewAnswer, lookUp, raise]);
    const pieces = [];
    assert.equal(
      await complete(turn(VIEW), (piece) => pieces.push(piece)),
      viewAnswer
    );
    assert.equal(pieces.join(""), viewAnswer);
    await complete(turn(EDIT));
    await complete(turn(afterLookup));
    assert.deepEqual(store.answers, saved().answers);
    assert.equal(saves.length, 3);
    assert.equal(saves[0].answers.length, 1);
  });

  it("replays exactly what it recorded", async () => {
    const { complete, store } = recorder([viewAnswer, lookUp, raise]);
    await complete(turn(VIEW));
    await complete(turn(EDIT));
    await complete(turn(afterLookup));
    const replay = replayComplete(store, { sleep: () => Promise.resolve() });
    assert.equal(await replay({ user: VIEW }), viewAnswer);
    assert.equal(await replay({ user: EDIT }), lookUp);
    assert.equal(await replay({ user: afterLookup }), raise);
  });

  it("starts a question again when it is asked again", async () => {
    const { complete, store } = recorder([lookUp, raise, raise]);
    await complete(turn(EDIT));
    await complete(turn(afterLookup));
    await complete(turn(EDIT));
    assert.equal(store.answers.length, 1);
    assert.deepEqual(store.answers[0].phases.map(documentOf), [raise]);
  });

  it("gives the model what was said before", async () => {
    const { complete, asked } = recorder([raise]);
    await complete(
      turn(EDIT, [
        { role: "user", text: VIEW },
        { role: "assistant", text: "Showing the Platform team." },
      ])
    );
    assert.equal(
      asked[0].user,
      `Earlier, the reader said: ${VIEW}\nEarlier, you answered: Showing the Platform team.\n\n${EDIT}`
    );
    assert.equal(asked[0].system, SYSTEM);
    assert.equal(promptWithHistory(EDIT, []), EDIT);
  });

  it("keeps the whole document as one piece when the pieces do not add up", async () => {
    const { complete, store } = recorder([viewAnswer], {
      ask: (_prompt, onDelta) => {
        onDelta('{"text":"Showing');
        return Promise.resolve(viewAnswer);
      },
    });
    await complete(turn(VIEW));
    assert.deepEqual(store.answers[0].phases.map(documentOf), [viewAnswer]);
    assert.equal(store.answers[0].phases[0].fragments.length, 1);
  });

  it("asks again when a line stands beside the document", async () => {
    const { complete, store, asked } = recorder([
      `Let me look.\n${viewAnswer}`,
      viewAnswer,
    ]);
    const pieces = [];
    await complete(turn(VIEW), (piece) => pieces.push(piece));
    assert.equal(asked.length, 2);
    assert.equal(asked[0].user, VIEW);
    assert.match(asked[1].user, /could not be used: The answer is not JSON/);
    assert.equal(pieces.join(""), viewAnswer);
    assert.deepEqual(store.answers[0].phases.map(documentOf), [viewAnswer]);
  });

  it("saves nothing that fails the check, and records only the clip's questions", async () => {
    const bad = JSON.stringify({
      text: "Ok.",
      toolCalls: [{ name: "rows.delete", args: {} }],
    });
    const { complete, store, saves } = recorder([bad, bad, bad, bad, raise]);
    await assert.rejects(complete(turn(VIEW)), /does not offer/);
    await assert.rejects(
      complete(turn("Delete everything.")),
      /Only the clip's questions are recorded/
    );
    await assert.rejects(
      complete(turn(afterLookup)),
      /arrived before the question itself/
    );
    assert.deepEqual(store.answers, []);
    assert.equal(saves.length, 0);
  });
});

describe("asking the Claude CLI", () => {
  it("asks for a stream with no tools, no session and no account settings", () => {
    const args = claudeArgs({
      systemFile: "clip/system.txt",
      model: "sonnet",
    });
    assert.equal(args[0], "--print");
    assert.equal(args[args.indexOf("--tools") + 1], "");
    assert.equal(
      args[args.indexOf("--system-prompt-file") + 1],
      "clip/system.txt"
    );
    assert.equal(args[args.indexOf("--model") + 1], "sonnet");
    assert.equal(args[args.indexOf("--output-format") + 1], "stream-json");
    for (const flag of [
      "--safe-mode",
      "--strict-mcp-config",
      "--disable-slash-commands",
      "--no-session-persistence",
      "--include-partial-messages",
    ]) {
      assert.equal(args.includes(flag), true, flag);
    }
    // Bare mode would use an API key in place of the signed-in account.
    assert.equal(args.includes("--bare"), false);
  });

  it("passes no API key on, and reads no instruction or memory file", () => {
    const env = cliEnvironment({
      PATH: "/usr/bin",
      HOME: "/home/x",
      ANTHROPIC_API_KEY: "sk-secret",
      ANTHROPIC_AUTH_TOKEN: "secret",
    });
    assert.equal("ANTHROPIC_API_KEY" in env, false);
    assert.equal("ANTHROPIC_AUTH_TOKEN" in env, false);
    assert.equal(env.PATH, "/usr/bin");
    assert.equal(env.CLAUDE_CODE_DISABLE_CLAUDE_MDS, "1");
    assert.equal(env.CLAUDE_CODE_DISABLE_AUTO_MEMORY, "1");
  });

  it("reads the pieces and the result out of the CLI's stream", () => {
    assert.deepEqual(
      readStreamLine(
        '{"type":"stream_event","event":{"type":"content_block_delta","delta":{"type":"text_delta","text":"{\\"text\\":"}}}'
      ),
      { delta: '{"text":' }
    );
    assert.deepEqual(
      readStreamLine(
        '{"type":"result","subtype":"success","is_error":false,"result":"{}"}'
      ),
      { result: "{}", isError: false }
    );
    // A failed sign-in still reads "success": `is_error` is what tells.
    assert.deepEqual(
      readStreamLine(
        '{"type":"result","subtype":"success","is_error":true,"result":"Not logged in"}'
      ),
      { result: "Not logged in", isError: true }
    );
  });

  it("skips every other line of the stream", () => {
    for (const line of [
      "",
      "   ",
      "not json",
      '{"type":"system","subtype":"init"}',
      '{"type":"stream_event","event":{"type":"message_start"}}',
      '{"type":"stream_event","event":{"type":"content_block_delta","delta":{"type":"thinking_delta","thinking":"hm"}}}',
      '{"type":"assistant","message":{"content":[]}}',
    ]) {
      assert.equal(readStreamLine(line), null, line);
    }
  });
});
