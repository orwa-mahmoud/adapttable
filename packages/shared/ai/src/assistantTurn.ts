/**
 * One turn: sending or resuming, streaming the reply, asking the reader, and
 * receiving or recovering from what came back.
 */

import {
  type AssistantAnswer,
  type AssistantAudio,
  type AssistantQuestion,
  type AssistantTransport,
  type AssistantTransportReply,
} from "./assistantContracts";
import {
  dropStreamingMessage,
  noteFailure,
  release,
} from "./assistantLifecycle";
import {
  type AssistantReceipt,
  receiptsFromResults,
  turnStatus,
} from "./assistantReceipts";
import {
  capabilityName,
  carried,
  current,
  deliverable,
  publish,
  push,
  setMessages,
  setStatus,
  viewNow,
} from "./assistantSnapshot";
import {
  type AssistantStoreState,
  EMPTY_TURN,
  exchanges,
  messageId,
  resumeWith,
  scheduleFlush,
  silentTurn,
  type TurnStart,
} from "./assistantState";
import { recordUndo } from "./assistantUndoFlow";
import { type AgentContextView } from "./contextSnapshot";
import { doneWorkOf } from "./doneWork";
import type { AgentSession } from "./types";

/**
 * Give a host capability's receipt something to say.
 *
 * `subjectFor` describes the built-ins and declines everything else, which
 * is right — only a host's own runner knows what its capability did. But
 * the catalog knows what it is CALLED, and a card reading "done" is the
 * defect this whole surface exists to fix.
 */
export function named(
  s: AssistantStoreState,
  receipts: readonly AssistantReceipt[],
  keys: readonly string[] | undefined
): readonly AssistantReceipt[] {
  return receipts.map((receipt, index) => {
    if (receipt.subject) return receipt;
    const key = keys?.[index];
    const name = key ? capabilityName(s, key) : undefined;
    if (!name) return receipt;
    return {
      ...receipt,
      subject: { kind: "operation", terms: [{ value: name }] },
    };
  });
}

/**
 * A reply with each action once. A backend that sends one call twice is
 * answered from the first, so nothing ran again and one receipt says it.
 */
function withoutRepeats(
  reply: AssistantTransportReply
): AssistantTransportReply {
  const { results, keys, subjects } = reply;
  const seen = new Set<string>();
  const repeats = new Set<number>();
  results?.forEach(({ ok, idempotencyKey, revision }, index) => {
    if (!ok) return;
    const action = JSON.stringify([keys?.[index], idempotencyKey, revision]);
    if (seen.has(action)) repeats.add(index);
    seen.add(action);
  });
  if (repeats.size === 0) return reply;
  const once = (_: unknown, index: number): boolean => !repeats.has(index);
  return {
    ...reply,
    results: results?.filter(once),
    keys: keys?.filter(once),
    subjects: subjects?.filter(once),
  };
}

/** Whether any of these calls changed the table, or its data. */
function changedAnything(
  s: AssistantStoreState,
  reply: AssistantTransportReply | undefined
): reply is AssistantTransportReply {
  const reads = new Set(
    s.live.session
      ?.catalog()
      .filter((entry) => entry.kind === "read")
      .map((entry) => entry.key)
  );
  return (
    reply?.results?.some(
      (result, index) => result.ok && !reads.has(reply.keys?.[index] ?? "")
    ) ?? false
  );
}

/** What a reply's calls did, as the receipts under its message. */
function receiptsOf(
  s: AssistantStoreState,
  reply: AssistantTransportReply
): readonly AssistantReceipt[] {
  // The table's own policy decides whether an applied write is saved or
  // staged; the result cannot say on its own.
  return receiptsFromResults(
    reply.results ?? [],
    reply.keys,
    s.live.session?.manifest().policy.commit,
    reply.subjects
  );
}

/** Add a reply to the conversation, with its receipts and its undo. */
function pushReply(
  s: AssistantStoreState,
  reply: AssistantTransportReply,
  receipts: readonly AssistantReceipt[],
  before: AgentContextView | null
): void {
  s.seq += 1;
  const id = messageId("assistant", s.seq);
  recordUndo(s, before, reply, id);
  push(s, {
    id,
    role: "assistant",
    text: reply.text,
    at: Date.now(),
    receipts: receipts.length > 0 ? named(s, receipts, reply.keys) : undefined,
    outcome: receipts.length > 0 ? turnStatus(receipts) : undefined,
  });
}

export function receive(
  s: AssistantStoreState,
  given: AssistantTransportReply,
  before: AgentContextView | null,
  was: string
): void {
  const reply = withoutRepeats(given);
  const receipts = receiptsOf(s, reply);
  // No words, nothing applied, and no reason given. Pushing that as a
  // message renders an empty bubble under a "ready" badge: the reader is
  // told the turn worked and handed nothing to read or act on. It is a
  // turn that failed to answer, and it is reported as one — draft restored,
  // so a retry is one keystroke.
  if (silentTurn(reply, receipts.length)) {
    if (s.draft === "") s.draft = was;
    s.error = EMPTY_TURN;
    s.errorCode = undefined;
    s.status = "error";
    publish(s);
    return;
  }
  pushReply(s, reply, receipts, before);
  if (reply.unresolved) {
    s.error = reply.unresolved.message;
    s.errorCode = reply.unresolved.code;
  }
  setStatus(
    s,
    receipts.some((receipt) => receipt.status === "awaiting-approval")
      ? "awaiting-approval"
      : "ready"
  );
  publish(s);
}

export function recover(
  s: AssistantStoreState,
  cause: unknown,
  aborted: boolean,
  was: string
): void {
  // Put the draft back unless the reader has already typed something else,
  // so a retry is one keystroke rather than retyping.
  if (s.draft === "") s.draft = was;
  // Stopping before a reply is not a failure to report as one, and nothing
  // is resent either way: an action whose outcome is unknown stays unknown.
  // A detached turn never reaches here at all: releasing the lane moves the
  // turn on, so the transport's eventual failure belongs to nobody.
  if (!aborted) {
    noteFailure(s, cause);
  }
  s.status = aborted ? "ready" : "error";
  publish(s);
}

/**
 * Put what the reader sent into the conversation.
 *
 * @returns The message's id; a resumed turn has none.
 */
function pushSent(
  s: AssistantStoreState,
  start: TurnStart
): string | undefined {
  if (start.kind !== "send") {
    // `push` publishes; a resumed turn has nothing new to say, so it says
    // only that it is running again.
    publish(s);
    return undefined;
  }
  s.seq += 1;
  if (!start.keepDraft) s.draft = "";
  const id = messageId("user", s.seq);
  push(s, {
    id,
    role: "user",
    text: start.text,
    at: Date.now(),
    ...(start.audio ? { transcribing: true } : {}),
  });
  return id;
}

export async function runTurn(
  s: AssistantStoreState,
  start: TurnStart,
  transport: AssistantTransport,
  session: AgentSession
): Promise<void> {
  s.sending = true;
  s.interrupted = undefined;
  const mine = s.generation;
  s.turn += 1;
  const id = s.turn;
  const controller = new AbortController();
  s.abort = controller;
  const previousDraft = s.draft;
  // Captured before the transport runs, which is before any of this turn's
  // calls can execute. Reading it afterwards would capture what the turn
  // already did. A resumed turn takes it fresh for the same reason: the
  // baseline is where the table is now, not where it was when the connection
  // was lost.
  const before = viewNow(s);
  s.error = undefined;
  s.errorCode = undefined;
  s.status = "sending";
  const userMessageId = pushSent(s, start);
  // What the backend heard replaces the recording's placeholder in the
  // reader's own message, once, while the turn is still the current one.
  let heard: string | undefined;
  /** A recording nobody transcribed stops claiming it is being transcribed. */
  const settleVoice = (): void => {
    if (userMessageId === undefined || heard !== undefined) return;
    if (
      !s.messages.some(
        (entry) => entry.id === userMessageId && entry.transcribing
      )
    ) {
      return;
    }
    setMessages(
      s,
      s.messages.map((entry) =>
        entry.id === userMessageId ? { ...entry, transcribing: false } : entry
      )
    );
    publish(s);
  };
  const writeTranscript = (text: string | undefined): void => {
    if (userMessageId === undefined || heard !== undefined) return;
    const words = text?.trim();
    if (!words || !deliverable(s, mine, id, controller)) return;
    heard = words;
    setMessages(
      s,
      s.messages.map((entry) =>
        entry.id === userMessageId
          ? { ...entry, text: words, transcribing: false }
          : entry
      )
    );
    publish(s);
  };

  // One provisional message, updated in place as text arrives. A new entry
  // per delta would make the transcript grow by a message a token.
  s.seq += 1;
  const streamingId = messageId("assistant", s.seq);
  s.streamingMessage = { id: streamingId, generation: mine, turn: id };
  let streamed = "";
  let streamPending = false;
  const flushStream = (): void => {
    streamPending = false;
    if (!deliverable(s, mine, id, controller)) return;
    // A frame queued before the reply landed still belongs to a turn that is
    // current and uncancelled, so the turn alone does not say whether this
    // update is still wanted. The provisional message does: the reply takes
    // it away, and an update with nothing left to write into is spent.
    if (s.streamingMessage?.id !== streamingId) return;
    const existing = s.messages.some((entry) => entry.id === streamingId);
    setMessages(
      s,
      existing
        ? s.messages.map((entry) =>
            entry.id === streamingId
              ? { ...entry, text: streamed, streaming: true }
              : entry
          )
        : [
            ...s.messages,
            {
              id: streamingId,
              role: "assistant" as const,
              text: streamed,
              at: Date.now(),
              streaming: true,
            },
          ]
    );
    publish(s);
  };

  /**
   * Keep what ran before the reader pressed Stop. The table has those changes,
   * so the conversation says so and offers their undo; the words of an answer
   * nobody waits for are left out. A turn begun since is not interrupted.
   */
  const keepWhatRan = (done: AssistantTransportReply | undefined): void => {
    if (!current(s, mine) || s.interrupted !== "stopped") return;
    if (s.sending || s.turn !== id + 1 || !changedAnything(s, done)) return;
    const { results, keys, subjects } = withoutRepeats(done);
    const ran = { text: "", results, keys, subjects };
    pushReply(s, ran, receiptsOf(s, ran), before);
    publish(s);
  };

  const shared = {
    session,
    conversation: exchanges(carried(s)),
    signal: controller.signal,
    onResumable: (token: unknown) => {
      // Named while the turn runs, because a connection released afterwards
      // is exactly when it is needed.
      if (!deliverable(s, mine, id, controller)) return;
      s.resumable = {
        text: start.kind === "send" ? (heard ?? start.text) : start.handle.text,
        token,
      };
      publish(s);
    },
    onTranscript: writeTranscript,
    onPartialText: (partial: string) => {
      streamed = partial;
      // Coalesced rather than published per token: a repaint per delta is a
      // render storm, and the reader cannot read that fast anyway.
      if (streamPending) return;
      streamPending = true;
      scheduleFlush(flushStream);
    },
    askUser: (asked: AssistantQuestion) =>
      new Promise<AssistantAnswer | undefined>((settle) => {
        // A question from a turn that is no longer the current one is
        // answered by nobody: resolving immediately lets that transport
        // report it as unresolved instead of waiting on a reader who is
        // looking at a different conversation.
        if (!deliverable(s, mine, id, controller)) {
          settle(undefined);
          return;
        }
        s.seq += 1;
        s.asking = messageId("assistant", s.seq);
        push(s, {
          id: s.asking,
          role: "assistant",
          text: asked.question,
          at: Date.now(),
          question: asked,
        });
        s.resumeQuestion = settle;
        s.status = "awaiting-user";
        publish(s);
      }),
  };

  try {
    const reply =
      start.kind === "send"
        ? await transport.send({
            ...shared,
            text: start.text,
            ...(start.audio ? { audio: start.audio } : {}),
          })
        : await resumeWith(transport, shared, start.handle);
    writeTranscript(reply.transcript);
    // The provisional message goes when the real one lands. A reply is the
    // authority for what happened; the words that preceded it are not.
    dropStreamingMessage(s, mine, id);
    // A transport is asked to honour `signal`, but it is host code and may
    // not. Stop has to hold either way, so delivery is gated on the signal
    // as well as on the turn still being the current one.
    if (deliverable(s, mine, id, controller)) {
      // Whatever was left to come back to has arrived.
      s.resumable = undefined;
      receive(s, reply, before, previousDraft);
    } else keepWhatRan(reply);
  } catch (cause) {
    // An abandoned stream leaves no words behind: the partial message is
    // dropped. A call that ran before it broke did change the table.
    dropStreamingMessage(s, mine, id);
    const done = doneWorkOf(cause);
    if (!current(s, mine) || s.turn !== id) keepWhatRan(done);
    else if (!controller.signal.aborted && changedAnything(s, done)) {
      receive(s, done, before, previousDraft);
      noteFailure(s, cause);
      publish(s);
    } else recover(s, cause, controller.signal.aborted, previousDraft);
  } finally {
    settleVoice();
    release(s, mine, id);
  }
}

/** What a turn runs over, or nothing once the panel says it is missing. */
function connectionOf(s: AssistantStoreState) {
  const { transport, session } = s.live;
  if (transport && session) return { transport, session };
  s.status = "disconnected";
  s.error = "no transport is connected";
  s.errorCode = undefined;
  publish(s);
  return undefined;
}

export async function send(
  s: AssistantStoreState,
  text?: string
): Promise<void> {
  if (s.disposed) return;
  const outgoing = (text ?? s.draft).trim();
  if (!outgoing || s.sending) return;
  const live = connectionOf(s);
  if (!live) return;
  // A new question is not the old one: whatever was left running belongs to
  // a turn the reader has moved on from.
  s.resumable = undefined;
  await runTurn(
    s,
    { kind: "send", text: outgoing, keepDraft: text !== undefined },
    live.transport,
    live.session
  );
}

export async function sendClip(
  s: AssistantStoreState,
  clip: AssistantAudio
): Promise<void> {
  if (s.disposed || s.sending) return;
  const live = connectionOf(s);
  if (!live) return;
  s.resumable = undefined;
  await runTurn(
    s,
    { kind: "send", text: "", keepDraft: true, audio: clip },
    live.transport,
    live.session
  );
}
