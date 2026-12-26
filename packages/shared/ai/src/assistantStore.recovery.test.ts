/**
 * What the panel says and keeps when something arrives late, fails without an
 * explanation, or is asked for after the table has moved on.
 */
import { describe, expect, it, vi } from "vitest";

import { aguiToolName, aguiTransport } from "./agui";
import type {
  AssistantAnswer,
  AssistantTransport,
  AssistantTransportReply,
} from "./assistantContracts";
import { createTableAssistant } from "./assistantStore";
import { createAgentSession } from "./session";
import type { AgentObservation, AgentSession, ExecuteResult } from "./types";

function observation(patch: Partial<AgentObservation> = {}): AgentObservation {
  return {
    tableId: "orders",
    viewRevision: 1,
    featureIds: [],
    columns: [],
    source: {
      fullDataset: false,
      grouping: false,
      selectAcrossPages: false,
      exportScope: "page",
      totalCount: "loaded",
    },
    writePolicy: "allow",
    approval: "never",
    commit: "immediate",
    hasPagination: true,
    hasSearch: true,
    hasSort: false,
    hasFilters: false,
    hasExport: false,
    hasEdit: false,
    hasReorder: false,
    page: 1,
    limit: 10,
    search: "",
    pageMax: 50,
    rowAddressScope: "visible",
    ...patch,
  };
}

/** A table whose page moves, with the setter a test can break. */
function movingTable() {
  let page = 1;
  let revision = 1;
  const session = createAgentSession({
    observe: () => observation({ page, viewRevision: revision }),
    apply: {
      setPage: (next) => {
        page = next;
        revision += 1;
      },
      setSearch: vi.fn(),
    },
  });
  return { session, page: () => page };
}

/** One turn that pages to 4, through whichever session it is handed. */
const pagingTransport: AssistantTransport = {
  send: async ({ session }) => ({
    text: "Page 4.",
    keys: ["view.setPage"],
    results: [
      await session.execute(
        "view.setPage",
        { page: 4 },
        session.manifest().viewRevision,
        "page-4"
      ),
    ],
  }),
};

function pagingStore(table: ReturnType<typeof movingTable>) {
  let session: AgentSession = table.session;
  const inputs = () => ({
    session,
    transport: pagingTransport,
    contextInputs: () => ({ view: { page: table.page(), limit: 10 } }),
  });
  const store = createTableAssistant(inputs());
  store.connect();
  return {
    store,
    swap: (next: AgentSession) => {
      session = next;
      store.update(inputs());
    },
  };
}

const refusedResult = (code: string, key: string): ExecuteResult => ({
  ok: false,
  revision: 1,
  idempotencyKey: key,
  error: { code, message: code },
});

const settled = () => new Promise((resolve) => setTimeout(resolve, 0));

describe("a connection that answers late", () => {
  it.each(["accepts", "refuses"])(
    "stays disconnected when the backend %s after the panel let go",
    async (outcome) => {
      let settle: (() => void) | undefined;
      const store = createTableAssistant({
        session: movingTable().session,
        transport: {
          connect: () =>
            new Promise<void>((resolve, reject) => {
              settle = () =>
                outcome === "accepts"
                  ? resolve()
                  : reject(new Error("too late"));
            }),
          send: () => Promise.resolve({ text: "" }),
        },
      });
      store.connect();
      expect(store.getState().status).toBe("connecting");
      store.disconnect();
      settle?.();
      await settled();
      expect(store.getState().status).toBe("disconnected");
      expect(store.getState().error).toBeUndefined();
    }
  );

  it("connects and disconnects nothing once disposed", () => {
    const connect = vi.fn();
    const disconnect = vi.fn();
    const store = createTableAssistant({
      session: movingTable().session,
      transport: {
        connect,
        disconnect,
        send: () => Promise.resolve({ text: "" }),
      },
    });
    store.dispose();
    disconnect.mockClear();
    store.connect();
    store.disconnect();
    expect(connect).not.toHaveBeenCalled();
    expect(disconnect).not.toHaveBeenCalled();
  });
});

describe("a stopped turn that keeps talking", () => {
  it("takes no words, no handle and no question from it", async () => {
    const late: {
      partial?: (text: string) => void;
      resumable?: (token: string) => void;
      ask?: () => Promise<AssistantAnswer | undefined> | undefined;
    } = {};
    const store = createTableAssistant({
      session: movingTable().session,
      transport: {
        send: ({ onPartialText, onResumable, askUser }) => {
          late.partial = onPartialText;
          late.resumable = onResumable;
          late.ask = () =>
            askUser?.({ id: "q", question: "Which?", allowFreeText: true });
          return new Promise<AssistantTransportReply>(() => undefined);
        },
      },
    });
    store.connect();
    void store.send("count them");
    await settled();
    store.stop();
    const before = store.getState().messages;

    late.partial?.("One, two");
    late.resumable?.("job-1");
    await settled();

    // Resolved with nothing, so the transport can finish instead of waiting
    // on a reader who is looking at something else.
    await expect(late.ask?.()).resolves.toBeUndefined();
    expect(store.getState().messages).toBe(before);
    expect(store.getState().resumable).toBeUndefined();
    expect(store.getState().status).toBe("ready");
  });
});

describe("a turn that ends badly", () => {
  it("keeps what the reader has typed since when the reply is empty", async () => {
    let reply: ((value: AssistantTransportReply) => void) | undefined;
    const store = createTableAssistant({
      session: movingTable().session,
      transport: {
        send: () =>
          new Promise<AssistantTransportReply>((resolve) => {
            reply = resolve;
          }),
      },
    });
    store.connect();
    const turn = store.send("first question");
    await Promise.resolve();
    store.setDraft("a better question");
    reply?.({ text: "" });
    await turn;
    expect(store.getState().status).toBe("error");
    expect(store.getState().draft).toBe("a better question");
  });

  it("calls a turn cancelled when every action in it was", async () => {
    const store = createTableAssistant({
      session: movingTable().session,
      transport: {
        send: () =>
          Promise.resolve({
            text: "Stopped.",
            keys: ["view.setPage", "view.setSearch"],
            results: [
              refusedResult("cancelled", "a"),
              refusedResult("cancelled", "b"),
            ],
          }),
      },
    });
    store.connect();
    await store.send("do both");
    expect(store.getState().messages.at(-1)?.outcome).toBe("cancelled");
  });

  it("keeps the sentence a transport wrote for an action, and names no unknown one", async () => {
    const subject = { kind: "operation" as const, terms: [{ value: "Paid" }] };
    const ok = (key: string): ExecuteResult => ({
      ok: true,
      revision: 1,
      idempotencyKey: key,
      result: { ok: true },
    });
    const store = createTableAssistant({
      session: movingTable().session,
      transport: {
        send: () =>
          Promise.resolve({
            text: "Done.",
            keys: ["view.setPage"],
            results: [ok("a"), ok("b")],
            subjects: [subject],
          }),
      },
    });
    store.connect();
    await store.send("pay it");
    const receipts = store.getState().messages.at(-1)?.receipts;
    expect(receipts?.[0]?.subject).toEqual(subject);
    expect(receipts?.[1]?.subject).toBeUndefined();
  });

  it("stays disconnected when a disconnected conversation is cleared", () => {
    const store = createTableAssistant({ session: movingTable().session });
    store.connect();
    store.clear();
    expect(store.getState().status).toBe("disconnected");
  });
});

describe("an undo that cannot be finished", () => {
  it("says why when the table throws", async () => {
    const table = movingTable();
    const { store } = pagingStore(table);
    await store.send("page 4");
    vi.spyOn(table.session, "execute").mockRejectedValue(
      new Error("the table is gone")
    );
    await store.undoTurn();
    expect(store.getState().error).toBe("the table is gone");
    expect(table.page()).toBe(4);
  });

  it("says so when the table refuses without a reason", async () => {
    const table = movingTable();
    const { store } = pagingStore(table);
    await store.send("page 4");
    vi.spyOn(table.session, "execute").mockResolvedValue({
      ok: false,
      revision: 2,
      idempotencyKey: "undo",
    });
    const report = vi
      .spyOn(console, "error")
      .mockImplementation(() => undefined);
    await store.undoTurn();
    report.mockRestore();
    expect(store.getState().error).toBe("the undo did not finish");
    expect(store.getState().errorCode).toBe("undo-failed");
  });

  it("has a sentence for the session's refusal, and gives the host the whole of it", async () => {
    const table = movingTable();
    const { store } = pagingStore(table);
    await store.send("page 4");
    const error = {
      code: "revision-mismatch",
      message: "expected revision 3, table is at 4",
    };
    vi.spyOn(table.session, "execute").mockResolvedValue({
      ok: false,
      revision: 4,
      idempotencyKey: "undo",
      error,
    });
    const report = vi
      .spyOn(console, "error")
      .mockImplementation(() => undefined);
    await store.undoTurn();
    expect(store.getState()).toMatchObject({
      error: error.message,
      errorCode: "undo-failed",
    });
    expect(report).toHaveBeenCalledExactlyOnceWith(
      expect.any(String),
      expect.objectContaining({
        cause: { ok: false, revision: 4, idempotencyKey: "undo", error },
      })
    );
    report.mockRestore();
  });

  it("shows what the host's own callback says when it refuses the undo", async () => {
    const table = movingTable();
    const { store } = pagingStore(table);
    await store.send("page 4");
    vi.spyOn(table.session, "execute").mockResolvedValue({
      ok: false,
      revision: 2,
      idempotencyKey: "undo",
      error: { code: "apply-failed", message: "This page is locked." },
    });
    await store.undoTurn();
    expect(store.getState()).toMatchObject({
      error: "This page is locked.",
      errorCode: undefined,
    });
  });

  it("leaves the reader's own page alone when an action's undo comes late", async () => {
    const table = movingTable();
    const { store } = pagingStore(table);
    await store.send("page 4");
    await table.session.execute("view.setPage", { page: 7 }, 2, "reader");
    await store.undoAction("page-4");
    expect(table.page()).toBe(7);
  });
});

describe("a turn that ends after it changed the table", () => {
  const FAILED = new Error("socket closed");
  /** Pages to 4, then does what `next` does. */
  const pagingThen = (
    next: (signal: AbortSignal | undefined) => Promise<void> | void
  ): AssistantTransport =>
    aguiTransport({
      connection: {
        run: async function* ({ runId, threadId }, signal) {
          yield { type: "RUN_STARTED", threadId, runId };
          yield {
            type: "TOOL_CALL_START",
            toolCallId: "page",
            toolCallName: aguiToolName("orders", "view.setPage"),
          };
          yield {
            type: "TOOL_CALL_ARGS",
            toolCallId: "page",
            delta: '{"page":4}',
          };
          yield { type: "TOOL_CALL_END", toolCallId: "page" };
          await next(signal);
          yield { type: "RUN_FINISHED", threadId, runId };
        },
      },
    });
  function storeOver(transport: AssistantTransport) {
    const table = movingTable();
    const store = createTableAssistant({
      session: table.session,
      transport,
      contextInputs: () => ({ view: { page: table.page(), limit: 10 } }),
    });
    store.connect();
    return { table, store };
  }

  it("shows what ran, with its undo, when the stream breaks", async () => {
    const { table, store } = storeOver(
      pagingThen(() => {
        throw FAILED;
      })
    );
    await store.send("page 4");
    expect(table.page()).toBe(4);
    expect(store.getState().error).toBe("socket closed");
    const last = store.getState().messages.at(-1);
    expect(last?.role).toBe("assistant");
    expect(last?.receipts?.map((receipt) => receipt.status)).toEqual([
      "executed",
    ]);
    await store.undoTurn();
    expect(table.page()).toBe(1);
  });

  it("shows what ran before Stop, and leaves the later words out", async () => {
    const { table, store } = storeOver(
      pagingThen(
        (signal) =>
          new Promise((resolve) => {
            signal?.addEventListener("abort", () => resolve());
          })
      )
    );
    const turn = store.send("page 4");
    await vi.waitFor(() => expect(table.page()).toBe(4));
    store.stop();
    await turn;
    expect(store.getState()).toMatchObject({
      status: "ready",
      busy: false,
      error: undefined,
    });
    const last = store.getState().messages.at(-1);
    expect(last?.text).toBe("");
    expect(last?.receipts).toHaveLength(1);
    await store.undoTurn();
    expect(table.page()).toBe(1);
  });

  it("adds nothing to a conversation cleared meanwhile", async () => {
    const { table, store } = storeOver(
      pagingThen(
        (signal) =>
          new Promise((resolve) => {
            signal?.addEventListener("abort", () => resolve());
          })
      )
    );
    const turn = store.send("page 4");
    await vi.waitFor(() => expect(table.page()).toBe(4));
    store.clear();
    await turn;
    expect(store.getState().messages).toEqual([]);
  });

  it("gives one receipt and an undo to a call the backend sends twice", async () => {
    const { table, store } = storeOver({
      send: async ({ session }) => {
        const revision = session.manifest().viewRevision;
        const call = () =>
          session.execute("view.setPage", { page: 4 }, revision, "same");
        return {
          text: "Page 4.",
          keys: ["view.setPage", "view.setPage"],
          results: [await call(), await call()],
        };
      },
    });
    await store.send("page 4");
    expect(store.getState().messages.at(-1)?.receipts).toHaveLength(1);
    await store.undoAction("same");
    expect(table.page()).toBe(1);
  });
});

describe("a table that goes away and comes back", () => {
  it("keeps the conversation for the same table, and clears it for another", async () => {
    const table = movingTable();
    const transport = pagingTransport;
    const store = createTableAssistant({ session: table.session, transport });
    store.connect();
    await store.send("page 4");
    store.update({ session: undefined, transport });
    expect(store.getState().status).toBe("disconnected");
    expect(store.getState().messages).toHaveLength(2);

    store.update({ session: movingTable().session, transport });
    expect(store.getState().messages).toHaveLength(2);

    const other = createAgentSession({
      observe: () => observation({ tableId: "invoices" }),
      apply: {},
    });
    store.update({ session: undefined, transport });
    store.update({ session: other, transport });
    expect(store.getState().messages).toEqual([]);
  });

  it("offers nothing to click while there is no table", async () => {
    const send = vi.fn(() => Promise.resolve({ text: "" }));
    const store = createTableAssistant({
      session: undefined,
      transport: { send },
      suggestions: [
        {
          id: "s",
          title: "Page 4",
          prompt: "page 4",
          requires: ["view.setPage"],
        },
      ],
    });
    store.connect();
    expect(store.getState().suggestions).toEqual([]);
    await store.runSuggestion("s");
    expect(send).not.toHaveBeenCalled();
  });
});
