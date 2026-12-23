/**
 * The controller's rules, driven the way a panel drives them.
 *
 * Every test here is about a boundary a conversation crosses: a reply that
 * arrives late, a second Send while the first is open, a table that changes
 * underneath, an unmount mid-turn. None of them is visible from the session
 * alone.
 */
import {
  type AgentObservation,
  type AgentSession,
  type AssistantAudio,
  type AssistantSendInput,
  type AssistantSuggestion,
  type AssistantTransport,
  type AssistantTransportReply,
  createAgentSession,
  type ExecuteResult,
} from "@adapttable/ai";
import {
  AGENT_VIEW_STATE,
  type AgentViewState,
  FeatureStateScope,
} from "@adapttable/react/adapter";
import { act, renderHook, waitFor } from "@testing-library/react";
import { type ReactNode, StrictMode, useRef } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

import { useTableAssistant } from "./assistant";

const observation = (
  patch: Partial<AgentObservation> = {}
): AgentObservation => ({
  tableId: "orders",
  viewRevision: 1,
  featureIds: [],
  columns: [
    {
      id: "name",
      label: "Name",
      type: "string",
      readable: true,
      writable: false,
      sortable: true,
    },
  ],
  source: {
    fullDataset: false,
    grouping: false,
    selectAcrossPages: false,
    exportScope: "page",
    totalCount: "loaded",
  },
  writePolicy: "allow",
  hasPagination: true,
  hasSearch: true,
  hasSort: true,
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
});

const newSession = (patch: Partial<AgentObservation> = {}): AgentSession =>
  createAgentSession({ observe: () => observation(patch), apply: {} });

/**
 * One session per test, held across renders.
 *
 * A session is stable identity in a real table — it comes from feature state
 * — and the controller treats a NEW one as a new table, so building one
 * inside the render callback would reset the conversation on every render.
 */
function useHeldSession(patch: Partial<AgentObservation> = {}): AgentSession {
  const held = useRef<AgentSession | undefined>(undefined);
  held.current ??= newSession(patch);
  return held.current;
}

/** A transport whose reply the test releases by hand. */
function deferredTransport(): {
  transport: AssistantTransport;
  settle: (reply: AssistantTransportReply) => void;
  fail: (error: Error) => void;
  sends: number;
  aborted: () => boolean;
} {
  let resolve: ((reply: AssistantTransportReply) => void) | undefined;
  let reject: ((error: Error) => void) | undefined;
  let sawAbort = false;
  const state = {
    transport: {
      send: (input) => {
        state.sends += 1;
        input.signal?.addEventListener("abort", () => {
          sawAbort = true;
          reject?.(new Error("aborted"));
        });
        return new Promise<AssistantTransportReply>((res, rej) => {
          resolve = res;
          reject = rej;
        });
      },
    } as AssistantTransport,
    settle: (reply: AssistantTransportReply) => resolve?.(reply),
    fail: (error: Error) => reject?.(error),
    sends: 0,
    aborted: () => sawAbort,
  };
  return state;
}

const okResult = (key: string): ExecuteResult => ({
  ok: true,
  revision: 2,
  idempotencyKey: key,
  result: { ok: true },
});

describe("connection", () => {
  it("keeps the assistant connected and usable through Strict Mode effect replay", async () => {
    const connect = vi.fn();
    const disconnect = vi.fn();
    const transport: AssistantTransport = {
      connect,
      disconnect,
      send: () => Promise.resolve({ text: "Ready to help." }),
    };
    const { result, rerender, unmount } = renderHook(
      () => useTableAssistant({ session: useHeldSession(), transport }),
      { wrapper: StrictMode }
    );

    await waitFor(() => expect(result.current.status).toBe("ready"));
    act(() => result.current.setDraft("hello"));
    rerender();
    expect(result.current.draft).toBe("hello");
    await act(async () => result.current.send());
    expect(result.current.messages.map((message) => message.text)).toEqual([
      "hello",
      "Ready to help.",
    ]);
    expect(connect).toHaveBeenCalledTimes(2);
    expect(disconnect).toHaveBeenCalledTimes(1);
    unmount();
    expect(disconnect).toHaveBeenCalledTimes(2);
  });

  it("is disconnected without a transport", () => {
    const { result } = renderHook(() =>
      useTableAssistant({ session: useHeldSession() })
    );

    expect(result.current.status).toBe("disconnected");
  });

  it("is ready straight away when the transport needs no handshake", () => {
    const { result } = renderHook(() =>
      useTableAssistant({
        session: useHeldSession(),
        transport: { send: () => Promise.resolve({ text: "" }) },
      })
    );

    expect(result.current.status).toBe("ready");
  });

  it("reports a handshake that fails", async () => {
    const transport: AssistantTransport = {
      connect: () => Promise.reject(new Error("endpoint refused")),
      send: () => Promise.resolve({ text: "" }),
    };
    const { result } = renderHook(() =>
      useTableAssistant({ session: useHeldSession(), transport })
    );

    await waitFor(() => {
      expect(result.current.status).toBe("error");
    });
    expect(result.current.error).toBe("endpoint refused");
  });

  it("releases the transport on unmount", () => {
    const disconnect = vi.fn();
    const transport: AssistantTransport = {
      connect: () => undefined,
      send: () => Promise.resolve({ text: "" }),
      disconnect,
    };
    const { unmount } = renderHook(() =>
      useTableAssistant({ session: useHeldSession(), transport })
    );
    unmount();

    expect(disconnect).toHaveBeenCalled();
  });

  it("hands durable work to the host when unmounting during a turn", async () => {
    const onDetach = vi.fn();
    const disconnect = vi.fn();
    let settle: ((reply: AssistantTransportReply) => void) | undefined;
    const transport: AssistantTransport = {
      disconnect,
      send: ({ onResumable }) => {
        onResumable?.("job-1");
        return new Promise((resolve) => {
          settle = resolve;
        });
      },
    };
    const { result, unmount } = renderHook(() =>
      useTableAssistant({ session: useHeldSession(), transport, onDetach })
    );
    let turn: Promise<void> | undefined;
    act(() => {
      turn = result.current.send("count everything");
    });
    await waitFor(() => expect(result.current.resumable?.token).toBe("job-1"));
    unmount();

    expect(onDetach).toHaveBeenCalledExactlyOnceWith({
      text: "count everything",
      token: "job-1",
    });
    expect(disconnect).toHaveBeenCalledOnce();
    settle?.({ text: "Late reply" });
    await turn;
    expect(
      result.current.messages.some((message) => message.text === "Late reply")
    ).toBe(false);
  });

  it("retires retained send callbacks after unmount", async () => {
    const send = vi.fn(() => Promise.resolve({ text: "done" }));
    const { result, unmount } = renderHook(() =>
      useTableAssistant({ session: useHeldSession(), transport: { send } })
    );
    const retainedSend = result.current.send;
    unmount();
    await Promise.resolve();
    await retainedSend("must not run");
    expect(send).not.toHaveBeenCalled();
  });

  it("renders on the server closed and without connecting", () => {
    const connect = vi.fn(() => Promise.resolve());
    const send = vi.fn(() => Promise.resolve({ text: "" }));
    function Panel() {
      const assistant = useTableAssistant({
        session: useHeldSession(),
        transport: { connect, send },
        messages: [{ id: "saved", role: "assistant", text: "Welcome", at: 1 }],
      });
      return (
        <output>
          {`${assistant.open ? "open" : "closed"}: ${assistant.messages[0]?.text}`}
        </output>
      );
    }
    expect(renderToString(<Panel />)).toContain("closed: Welcome");
    expect(connect).not.toHaveBeenCalled();
    expect(send).not.toHaveBeenCalled();
  });
});

describe("sending", () => {
  it("records the turn and its receipts", async () => {
    const transport: AssistantTransport = {
      send: () =>
        Promise.resolve({
          text: "Went to page 2.",
          results: [okResult("a")],
          keys: ["view.setPage"],
        }),
    };
    const { result } = renderHook(() =>
      useTableAssistant({ session: useHeldSession(), transport })
    );

    await act(async () => {
      await result.current.send("go to page 2");
    });

    expect(result.current.messages.map((m) => [m.role, m.text])).toEqual([
      ["user", "go to page 2"],
      ["assistant", "Went to page 2."],
    ]);
    expect(result.current.messages[1]?.receipts?.[0]).toMatchObject({
      status: "executed",
      capabilityKey: "view.setPage",
    });
    expect(result.current.messages[1]?.outcome).toBe("applied");
    expect(result.current.status).toBe("ready");
  });

  it("keeps message ids unique and stable", async () => {
    const transport: AssistantTransport = {
      send: () => Promise.resolve({ text: "ok" }),
    };
    const { result } = renderHook(() =>
      useTableAssistant({ session: useHeldSession(), transport })
    );

    await act(async () => {
      await result.current.send("one");
    });
    await act(async () => {
      await result.current.send("two");
    });

    const ids = result.current.messages.map((m) => m.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("refuses a second send while one is open", async () => {
    const deferred = deferredTransport();
    const { result } = renderHook(() =>
      useTableAssistant({
        session: useHeldSession(),
        transport: deferred.transport,
      })
    );

    act(() => {
      void result.current.send("first");
    });
    act(() => {
      void result.current.send("second");
    });

    // Reserved before the first await, so the second click never opens a
    // turn — two turns interleaving actions against one table is the bug.
    expect(deferred.sends).toBe(1);
    expect(result.current.messages).toHaveLength(1);

    await act(async () => {
      deferred.settle({ text: "done" });
      await Promise.resolve();
    });
    expect(result.current.status).toBe("ready");
  });

  it("sends nothing for an empty or blank draft", async () => {
    const send = vi.fn<AssistantTransport["send"]>(() =>
      Promise.resolve({ text: "" })
    );
    const { result } = renderHook(() =>
      useTableAssistant({ session: useHeldSession(), transport: { send } })
    );

    await act(async () => {
      await result.current.send("   ");
    });

    expect(send).not.toHaveBeenCalled();
    expect(result.current.messages).toEqual([]);
  });

  it("clears the draft it sent and puts it back when the turn fails", async () => {
    const deferred = deferredTransport();
    const { result } = renderHook(() =>
      useTableAssistant({
        session: useHeldSession(),
        transport: deferred.transport,
      })
    );

    act(() => {
      result.current.setDraft("group by city");
    });
    act(() => {
      void result.current.send();
    });
    expect(result.current.draft).toBe("");

    await act(async () => {
      deferred.fail(new Error("backend down"));
      await Promise.resolve();
    });

    // Losing what someone typed because a backend was down is worse than
    // the outage itself.
    expect(result.current.draft).toBe("group by city");
    expect(result.current.status).toBe("error");
    expect(result.current.error).toBe("backend down");
  });

  it("does not overwrite a draft the reader retyped while waiting", async () => {
    const deferred = deferredTransport();
    const { result } = renderHook(() =>
      useTableAssistant({
        session: useHeldSession(),
        transport: deferred.transport,
      })
    );

    act(() => {
      result.current.setDraft("first");
    });
    act(() => {
      void result.current.send();
    });
    act(() => {
      result.current.setDraft("something else");
    });
    await act(async () => {
      deferred.fail(new Error("down"));
      await Promise.resolve();
    });

    expect(result.current.draft).toBe("something else");
  });

  it("reports a partial turn as partial", async () => {
    const transport: AssistantTransport = {
      send: () =>
        Promise.resolve({
          text: "Two of three.",
          results: [
            okResult("a"),
            okResult("b"),
            {
              ok: false,
              revision: 2,
              idempotencyKey: "c",
              error: { code: "revision-mismatch", message: "moved on" },
            },
          ],
        }),
    };
    const { result } = renderHook(() =>
      useTableAssistant({ session: useHeldSession(), transport })
    );

    await act(async () => {
      await result.current.send("do three things");
    });

    expect(result.current.messages[1]?.outcome).toBe("partial");
    expect(result.current.messages[1]?.receipts?.[2]?.status).toBe("stale");
  });

  it("waits on a human when an action parks for approval", async () => {
    const transport: AssistantTransport = {
      send: () =>
        Promise.resolve({
          text: "Needs your approval.",
          results: [
            {
              ok: true,
              revision: 2,
              idempotencyKey: "a",
              result: { proposals: [], applied: false, approval: "pending" },
            },
          ],
        }),
    };
    const { result } = renderHook(() =>
      useTableAssistant({ session: useHeldSession(), transport })
    );

    await act(async () => {
      await result.current.send("raise every salary");
    });

    expect(result.current.status).toBe("awaiting-approval");
  });
});

describe("stopping", () => {
  it("aborts the turn and returns to ready without an error", async () => {
    const deferred = deferredTransport();
    const { result } = renderHook(() =>
      useTableAssistant({
        session: useHeldSession(),
        transport: deferred.transport,
      })
    );

    act(() => {
      void result.current.send("something slow");
    });
    await act(async () => {
      result.current.stop();
      await Promise.resolve();
    });

    expect(deferred.aborted()).toBe(true);
    // Stopping is a choice, not a failure — and nothing is resent, so an
    // action whose outcome is unknown stays unknown.
    expect(result.current.status).toBe("ready");
    expect(result.current.error).toBeUndefined();
    expect(deferred.sends).toBe(1);
  });

  it("is safe with nothing in flight", () => {
    const { result } = renderHook(() =>
      useTableAssistant({
        session: useHeldSession(),
        transport: { send: () => Promise.resolve({ text: "" }) },
      })
    );

    expect(() => {
      result.current.stop();
    }).not.toThrow();
  });

  it("frees the lane so the next send works", async () => {
    const deferred = deferredTransport();
    const { result } = renderHook(() =>
      useTableAssistant({
        session: useHeldSession(),
        transport: deferred.transport,
      })
    );

    act(() => {
      void result.current.send("first");
    });
    await act(async () => {
      result.current.stop();
      await Promise.resolve();
    });
    act(() => {
      void result.current.send("second");
    });

    expect(deferred.sends).toBe(2);
  });
});

/**
 * Stop has to hold against a transport that does not cooperate.
 *
 * `signal` is a request, and a transport is host code: it may ignore it, or
 * be a fetch to something that never answers. What the panel controls is what
 * it DOES with a late reply, and what it lets the reader do next.
 */
describe("stopping a transport that does not cooperate", () => {
  /**
   * Resolves only when the test says so, never watches its signal, and keeps
   * a resolver PER call so a specific turn can be answered late.
   */
  function stubborn(): {
    transport: AssistantTransport;
    settleTurn: (index: number, reply: AssistantTransportReply) => void;
    settle: (reply: AssistantTransportReply) => void;
    sends: number;
  } {
    const resolvers: ((reply: AssistantTransportReply) => void)[] = [];
    const state = {
      transport: {
        send: () => {
          state.sends += 1;
          return new Promise<AssistantTransportReply>((res) => {
            resolvers.push(res);
          });
        },
      } as AssistantTransport,
      settleTurn: (index: number, reply: AssistantTransportReply) =>
        resolvers[index]?.(reply),
      settle: (reply: AssistantTransportReply) =>
        resolvers[resolvers.length - 1]?.(reply),
      sends: 0,
    };
    return state;
  }

  it("drops a reply that arrives after Stop", async () => {
    const stub = stubborn();
    const { result } = renderHook(() =>
      useTableAssistant({
        session: useHeldSession(),
        transport: stub.transport,
      })
    );

    act(() => {
      void result.current.send("something slow");
    });
    act(() => {
      result.current.stop();
    });
    await act(async () => {
      stub.settle({ text: "here it is anyway" });
      await Promise.resolve();
    });

    // The reader stopped it. Appending the reply as though nothing happened
    // is the one thing Stop must not do.
    expect(result.current.messages.map((m) => m.text)).toEqual([
      "something slow",
    ]);
    expect(result.current.status).toBe("ready");
  });

  it("frees the panel even though the transport never settles", () => {
    const stub = stubborn();
    const { result } = renderHook(() =>
      useTableAssistant({
        session: useHeldSession(),
        transport: stub.transport,
      })
    );

    act(() => {
      void result.current.send("first");
    });
    act(() => {
      result.current.stop();
    });

    // Waiting for a transport that never answers would hold the panel busy
    // forever.
    expect(result.current.status).toBe("ready");
    act(() => {
      void result.current.send("second");
    });
    expect(stub.sends).toBe(2);
  });

  it("lets the stopped turn's reply not disturb the next one", async () => {
    const first = stubborn();
    const { result } = renderHook(() =>
      useTableAssistant({
        session: useHeldSession(),
        transport: first.transport,
      })
    );

    act(() => {
      void result.current.send("first");
    });
    act(() => {
      result.current.stop();
    });
    act(() => {
      void result.current.send("second");
    });

    // The abandoned turn answers late, while a newer one is open.
    await act(async () => {
      first.settleTurn(0, { text: "answer to the first" });
      await Promise.resolve();
    });

    expect(result.current.messages.map((m) => m.text)).toEqual([
      "first",
      "second",
    ]);
    // The later turn is still open — an earlier turn's completion must not
    // release the lane the current one is holding.
    expect(result.current.status).toBe("sending");
  });

  it("does nothing when Stop is pressed with nothing running", () => {
    const { result } = renderHook(() =>
      useTableAssistant({
        session: useHeldSession(),
        transport: { send: () => Promise.resolve({ text: "" }) },
      })
    );

    act(() => {
      result.current.stop();
    });

    expect(result.current.status).toBe("ready");
  });

  it("never resends after a stop", async () => {
    const stub = stubborn();
    const { result } = renderHook(() =>
      useTableAssistant({
        session: useHeldSession(),
        transport: stub.transport,
      })
    );

    act(() => {
      void result.current.send("a write, perhaps");
    });
    act(() => {
      result.current.stop();
    });
    await act(async () => {
      await Promise.resolve();
    });

    // An action whose outcome is unknown stays unknown. Retrying it is how a
    // stopped edit becomes two edits.
    expect(stub.sends).toBe(1);
  });
});

describe("late replies", () => {
  it("drops a reply that arrives after the table changed", async () => {
    const deferred = deferredTransport();
    const first = newSession();
    const second = newSession({ tableId: "invoices" });
    const { result, rerender } = renderHook(
      ({ session }: { session: AgentSession }) =>
        useTableAssistant({ session, transport: deferred.transport }),
      { initialProps: { session: first } }
    );

    act(() => {
      void result.current.send("about orders");
    });
    rerender({ session: second });
    await act(async () => {
      deferred.settle({ text: "an answer about orders" });
      await Promise.resolve();
    });

    // The transcript belonged to the previous table; letting the reply land
    // would put an answer about orders under a table of invoices.
    expect(result.current.messages).toEqual([]);
  });

  it("drops a reply that arrives after unmount", async () => {
    const deferred = deferredTransport();
    const { result, unmount } = renderHook(() =>
      useTableAssistant({
        session: useHeldSession(),
        transport: deferred.transport,
      })
    );

    act(() => {
      void result.current.send("hello");
    });
    unmount();

    // Unmount aborts the send: a transport left running keeps a request open
    // for a panel that no longer exists.
    expect(deferred.aborted()).toBe(true);

    await act(async () => {
      deferred.settle({ text: "too late" });
      await Promise.resolve();
    });
  });
});

describe("voice clips", () => {
  const clip: AssistantAudio = {
    mimeType: "audio/webm",
    base64: "AAAA",
    durationMs: 1200,
  };

  it("sends the recording and shows what the backend heard as the reader's message", async () => {
    const deferred = deferredTransport();
    const inputs: AssistantSendInput[] = [];
    const send = deferred.transport.send.bind(deferred.transport);
    const transport: AssistantTransport = {
      send: (input) => {
        inputs.push(input);
        return send(input);
      },
    };
    const { result } = renderHook(() =>
      useTableAssistant({ session: useHeldSession(), transport })
    );

    let sent: Promise<void> | undefined;
    act(() => {
      sent = result.current.sendClip(clip);
    });

    expect(result.current.messages).toHaveLength(1);
    expect(result.current.messages[0]).toMatchObject({
      role: "user",
      text: "",
      transcribing: true,
    });

    await act(async () => {
      deferred.settle({ text: "Done.", transcript: "  show open orders " });
      await sent;
    });

    expect(inputs).toHaveLength(1);
    expect(inputs[0]?.audio).toEqual(clip);
    const mine = result.current.messages.find(
      (message) => message.role === "user"
    );
    expect(mine?.text).toBe("show open orders");
    expect(mine?.transcribing).not.toBe(true);
  });
});

describe("the transcript", () => {
  it("clears when nothing is in flight", async () => {
    const { result } = renderHook(() =>
      useTableAssistant({
        session: useHeldSession(),
        transport: { send: () => Promise.resolve({ text: "ok" }) },
      })
    );

    await act(async () => {
      await result.current.send("hello");
    });
    act(() => {
      result.current.clear();
    });

    expect(result.current.messages).toEqual([]);
  });

  it("ends the turn when the reader clears mid-flight", async () => {
    const deferred = deferredTransport();
    const { result } = renderHook(() =>
      useTableAssistant({
        session: useHeldSession(),
        transport: deferred.transport,
      })
    );

    act(() => {
      void result.current.send("hello");
    });
    act(() => {
      result.current.clear();
    });

    // A reader who asks for a clear transcript means it. The turn is ended
    // rather than left running with nowhere to land — which is worse than
    // ending one they have visibly abandoned.
    expect(result.current.messages).toHaveLength(0);
    expect(result.current.busy).toBe(false);
    await act(async () => {
      deferred.settle({ text: "done" });
      await Promise.resolve();
    });
  });

  it("starts empty for a new table", async () => {
    const first = newSession();
    const { result, rerender } = renderHook(
      ({ session }: { session: AgentSession }) =>
        useTableAssistant({
          session,
          transport: { send: () => Promise.resolve({ text: "ok" }) },
        }),
      { initialProps: { session: first } }
    );

    await act(async () => {
      await result.current.send("hello");
    });
    expect(result.current.messages).toHaveLength(2);

    rerender({ session: newSession({ tableId: "invoices" }) });
    expect(result.current.messages).toEqual([]);
  });
});

describe("suggestions", () => {
  const SUGGESTIONS: AssistantSuggestion[] = [
    {
      id: "s1",
      title: "Page 2",
      prompt: "go to page 2",
      requires: ["view.setPage"],
    },
    {
      id: "s2",
      title: "Group",
      prompt: "group by city",
      requires: ["view.setGroupBy"],
    },
    {
      id: "s3",
      title: "Sort",
      prompt: "sort by name",
      requires: ["view.setSort"],
    },
    {
      id: "s4",
      title: "Search",
      prompt: "find ada",
      requires: ["view.setSearch"],
    },
    { id: "s5", title: "Help", prompt: "what can you do?" },
  ];

  it("offers only what this table can run", () => {
    const { result } = renderHook(() =>
      useTableAssistant({
        session: useHeldSession(),
        transport: { send: () => Promise.resolve({ text: "" }) },
        suggestions: SUGGESTIONS,
      })
    );

    const offered = result.current.suggestions.map((s) => s.id);
    // Grouping is not wired on this table, so its chip is not shown.
    expect(offered).toEqual(["s1", "s3", "s4", "s5"]);
  });

  it("sends the exact prompt the reader saw", async () => {
    const send = vi.fn<AssistantTransport["send"]>(() =>
      Promise.resolve({ text: "ok" })
    );
    const { result } = renderHook(() =>
      useTableAssistant({
        session: useHeldSession(),
        transport: { send },
        suggestions: SUGGESTIONS,
      })
    );

    await act(async () => {
      await result.current.runSuggestion("s1");
    });

    expect(send).toHaveBeenCalledTimes(1);
    expect(send.mock.calls[0]?.[0].text).toBe("go to page 2");
    expect(result.current.messages[0]?.text).toBe("go to page 2");
  });

  it("runs nothing for a suggestion this table cannot serve", async () => {
    const send = vi.fn<AssistantTransport["send"]>(() =>
      Promise.resolve({ text: "ok" })
    );
    const { result } = renderHook(() =>
      useTableAssistant({
        session: useHeldSession(),
        transport: { send },
        suggestions: SUGGESTIONS,
      })
    );

    // Eligibility is re-checked at click time, not only when the chip was
    // rendered: a capability can disappear in between.
    await act(async () => {
      await result.current.runSuggestion("s2");
    });

    expect(send).not.toHaveBeenCalled();
    expect(result.current.messages).toEqual([]);
  });

  it("does not leave a suggestion's text in the draft box", async () => {
    const { result } = renderHook(() =>
      useTableAssistant({
        session: useHeldSession(),
        transport: { send: () => Promise.resolve({ text: "ok" }) },
        suggestions: SUGGESTIONS,
      })
    );

    act(() => {
      result.current.setDraft("half-typed question");
    });
    await act(async () => {
      await result.current.runSuggestion("s1");
    });

    // A chip is not the draft — what the reader was typing survives it.
    expect(result.current.draft).toBe("half-typed question");
  });
});

/**
 * A table keeps ONE session and changes its capabilities in place, so
 * eligibility that is cached by session identity is cached by the one thing
 * that never moves.
 */
describe("suggestions follow a session that changes in place", () => {
  const SUGGESTIONS: AssistantSuggestion[] = [
    {
      id: "group",
      title: "Group",
      prompt: "group by city",
      requires: ["view.setGroupBy"],
    },
    {
      id: "page",
      title: "Page 2",
      prompt: "go to page 2",
      requires: ["view.setPage"],
    },
  ];

  /** One session whose observation the test mutates, as a real table does. */
  function mutableSession(): {
    session: AgentSession;
    setGrouping: (on: boolean) => void;
  } {
    let grouping = false;
    return {
      session: createAgentSession({
        observe: () =>
          observation({
            // The panel: grouping reaches an agent only where it is live
            // state, not where a static feature reimposes its key.
            featureIds: grouping ? ["grouping-panel"] : [],
            source: {
              fullDataset: false,
              grouping: grouping ? "client" : false,
              selectAcrossPages: false,
              exportScope: "page",
              totalCount: "loaded",
            },
          }),
        apply: { setGroupBy: () => undefined, setPage: () => undefined },
      }),
      setGrouping: (on) => {
        grouping = on;
      },
    };
  }

  it("shows a suggestion once its capability is wired, on the SAME session", () => {
    const { session, setGrouping } = mutableSession();
    const { result, rerender } = renderHook(() =>
      useTableAssistant({
        session,
        transport: { send: () => Promise.resolve({ text: "ok" }) },
        suggestions: SUGGESTIONS,
      })
    );

    expect(result.current.suggestions.map((s) => s.id)).toEqual(["page"]);

    setGrouping(true);
    // An unrelated rerender — the session object never changed.
    rerender();

    expect(result.current.suggestions.map((s) => s.id)).toEqual([
      "group",
      "page",
    ]);
  });

  it("drops a suggestion once its capability goes away", () => {
    const { session, setGrouping } = mutableSession();
    setGrouping(true);
    const { result, rerender } = renderHook(() =>
      useTableAssistant({
        session,
        transport: { send: () => Promise.resolve({ text: "ok" }) },
        suggestions: SUGGESTIONS,
      })
    );
    expect(result.current.suggestions.map((s) => s.id)).toContain("group");

    setGrouping(false);
    rerender();

    expect(result.current.suggestions.map((s) => s.id)).not.toContain("group");
  });

  it("refuses a chip whose capability vanished between render and click", async () => {
    const send = vi.fn<AssistantTransport["send"]>(() =>
      Promise.resolve({ text: "ok" })
    );
    const { session, setGrouping } = mutableSession();
    setGrouping(true);
    const { result } = renderHook(() =>
      useTableAssistant({
        session,
        transport: { send },
        suggestions: SUGGESTIONS,
      })
    );
    expect(result.current.suggestions.map((s) => s.id)).toContain("group");

    // The table turns grouping off. React has not rerendered, so the chip the
    // reader is about to click is still on screen.
    setGrouping(false);
    await act(async () => {
      await result.current.runSuggestion("group");
    });

    // Sending it would have the executor refuse a prompt the reader was
    // invited to press.
    expect(send).not.toHaveBeenCalled();
    expect(result.current.messages).toEqual([]);
  });

  it("still runs a chip whose capability is still there", async () => {
    const send = vi.fn<AssistantTransport["send"]>(() =>
      Promise.resolve({ text: "ok" })
    );
    const { session } = mutableSession();
    const { result } = renderHook(() =>
      useTableAssistant({
        session,
        transport: { send },
        suggestions: SUGGESTIONS,
      })
    );

    await act(async () => {
      await result.current.runSuggestion("page");
    });

    expect(send).toHaveBeenCalledTimes(1);
    expect(send.mock.calls[0]?.[0].text).toBe("go to page 2");
  });
});

describe("panel state", () => {
  it("opens and closes on its own when uncontrolled", () => {
    const onOpenChange = vi.fn();
    const { result } = renderHook(() =>
      useTableAssistant({
        session: useHeldSession(),
        transport: { send: () => Promise.resolve({ text: "" }) },
        onOpenChange,
      })
    );

    expect(result.current.open).toBe(false);
    act(() => {
      result.current.setOpen(true);
    });

    expect(result.current.open).toBe(true);
    expect(onOpenChange).toHaveBeenCalledWith(true);
  });

  it("leaves a controlled panel to its owner", () => {
    const onOpenChange = vi.fn();
    const { result } = renderHook(() =>
      useTableAssistant({
        session: useHeldSession(),
        transport: { send: () => Promise.resolve({ text: "" }) },
        open: false,
        onOpenChange,
      })
    );

    act(() => {
      result.current.setOpen(true);
    });

    // The owner decides; the hook only asks.
    expect(result.current.open).toBe(false);
    expect(onOpenChange).toHaveBeenCalledWith(true);
  });

  it("follows the owner's open when it changes", () => {
    const onOpenChange = vi.fn();
    const { result, rerender } = renderHook(
      ({ open }: { open?: boolean }) =>
        useTableAssistant({ session: useHeldSession(), open, onOpenChange }),
      { initialProps: {} }
    );

    expect(result.current.open).toBe(false);
    rerender({ open: true });
    expect(result.current.open).toBe(true);
    act(() => {
      result.current.setOpen(false);
    });
    expect(result.current.open).toBe(true);
    expect(onOpenChange).toHaveBeenCalledExactlyOnceWith(false);
    rerender({ open: false });
    expect(result.current.open).toBe(false);
  });

  it("keeps the draft and the transcript across a close", async () => {
    const { result } = renderHook(() =>
      useTableAssistant({
        session: useHeldSession(),
        transport: { send: () => Promise.resolve({ text: "ok" }) },
      })
    );

    await act(async () => {
      await result.current.send("hello");
    });
    act(() => {
      result.current.setDraft("half-typed");
      result.current.setOpen(true);
    });
    act(() => {
      result.current.setOpen(false);
    });

    // Closing a panel is not a decision to discard anything.
    expect(result.current.draft).toBe("half-typed");
    expect(result.current.messages).toHaveLength(2);
  });
});

describe("two assistants", () => {
  it("keep separate transcripts", async () => {
    const transport: AssistantTransport = {
      send: ({ text }) => Promise.resolve({ text: `re: ${text}` }),
    };
    const a = renderHook(() =>
      useTableAssistant({ session: useHeldSession(), transport })
    );
    const b = renderHook(() =>
      useTableAssistant({
        session: useHeldSession({ tableId: "invoices" }),
        transport,
      })
    );

    await act(async () => {
      await a.result.current.send("about orders");
    });

    expect(a.result.current.messages).toHaveLength(2);
    expect(b.result.current.messages).toEqual([]);
  });
});

describe("what the reader waved through", () => {
  it("takes the host's own list when the panel sits outside the table", () => {
    // A panel mounted beside the table cannot read the table's feature state,
    // so the host wires `bridge.alwaysAllowed` and hands back what it
    // published. Without this the reader can allow a capability and have no
    // way to take it back.
    const revoke = vi.fn();
    const { result } = renderHook(() =>
      useTableAssistant({
        session: useHeldSession(),
        alwaysAllow: { capabilities: ["orders.archive"], revoke },
      })
    );

    // One entry per capability, each carrying whatever the table knows it as.
    expect(result.current.alwaysAllowed).toEqual([
      { capability: "orders.archive" },
    ]);
    result.current.revokeAlwaysAllow?.("orders.archive");
    expect(revoke).toHaveBeenCalledWith("orders.archive");
  });

  it("lists nothing when neither the host nor the table says", () => {
    const { result } = renderHook(() =>
      useTableAssistant({ session: useHeldSession() })
    );

    // An empty list is what the chrome checks: it draws nothing at all rather
    // than a heading over no capabilities.
    expect(result.current.alwaysAllowed).toEqual([]);
  });

  it("reads the table's own view when the host did not lift context", async () => {
    // Per-turn undo needs the page and sort the table is showing. A panel
    // inside the table has that from feature state; a host that already
    // lifted it passes `contextInputs` and this path stays unused.
    const read = vi.fn(() => ({ page: 2, search: "ada" }));
    const viewState: AgentViewState = { read };
    const { result } = renderHook(
      () =>
        useTableAssistant({
          session: useHeldSession(),
          transport: { send: () => Promise.resolve({ text: "done" }) },
        }),
      {
        wrapper: ({ children }: { children: ReactNode }) => (
          <FeatureStateScope stateKey={AGENT_VIEW_STATE} value={viewState}>
            {children}
          </FeatureStateScope>
        ),
      }
    );

    await act(async () => {
      await result.current.send("who is on page two");
    });
    expect(read).toHaveBeenCalled();
  });

  it("hands a host-owned transcript and a detach through to the store", () => {
    const onDetach = vi.fn();
    const onMessagesChange = vi.fn();
    const hosted: [] = [];
    const resumeHandle = { text: "who is on page two", token: "resume-1" };
    const transport = { send: () => Promise.resolve({ text: "" }) };
    const { result } = renderHook(() =>
      useTableAssistant({
        session: useHeldSession(),
        transport,
        onDetach,
        messages: hosted,
        onMessagesChange,
        conversation: 0,
        resumeHandle,
      })
    );
    expect(result.current.messages).toEqual([]);
  });
});

describe("what the reader is told when a turn cannot finish", () => {
  it("says no transport is connected when they send without one, and keeps the draft", async () => {
    const { result } = renderHook(() =>
      useTableAssistant({ session: useHeldSession() })
    );

    act(() => {
      result.current.setDraft("group by city");
    });
    await act(async () => {
      await result.current.send();
    });

    expect(result.current.status).toBe("disconnected");
    expect(result.current.error).toBe("no transport is connected");
    expect(result.current.messages).toEqual([]);
    expect(result.current.draft).toBe("group by city");
  });

  it("reports a reply with nothing in it as a failed turn and puts the draft back", async () => {
    const transport: AssistantTransport = {
      send: () => Promise.resolve({ text: "  " }),
    };
    const { result } = renderHook(() =>
      useTableAssistant({ session: useHeldSession(), transport })
    );

    act(() => {
      result.current.setDraft("group by city");
    });
    await act(async () => {
      await result.current.send();
    });

    // An empty bubble under a "ready" badge would say the turn worked.
    expect(result.current.status).toBe("error");
    expect(result.current.error).toContain("no text and nothing to apply");
    expect(result.current.draft).toBe("group by city");
    expect(result.current.messages.map((message) => message.role)).toEqual([
      "user",
    ]);
  });

  it("says why a turn ended with work still pending", async () => {
    const transport: AssistantTransport = {
      send: () =>
        Promise.resolve({
          text: "I sorted the table but could not filter it.",
          unresolved: {
            code: "round-limit",
            message: "the turn ran out of rounds",
            pending: ["view.setFilters"],
          },
        }),
    };
    const { result } = renderHook(() =>
      useTableAssistant({ session: useHeldSession(), transport })
    );

    await act(async () => {
      await result.current.send("sort and filter");
    });

    expect(result.current.status).toBe("ready");
    expect(result.current.error).toBe("the turn ran out of rounds");
    expect(result.current.errorCode).toBe("round-limit");
    expect(result.current.messages[1]?.text).toBe(
      "I sorted the table but could not filter it."
    );
  });
});

describe("work a previous page left running", () => {
  const resumeHandle = { text: "count everything", token: "job-1" };

  it("rejoins it from the handle the host kept, without repeating the reader's message", async () => {
    const resume = vi.fn<NonNullable<AssistantTransport["resume"]>>(() =>
      Promise.resolve({ text: "Counted 40 rows." })
    );
    const transport: AssistantTransport = {
      send: () => Promise.resolve({ text: "ok" }),
      resume,
    };
    const { result } = renderHook(() =>
      useTableAssistant({
        session: useHeldSession(),
        transport,
        resumeHandle,
      })
    );

    expect(result.current.resumable).toEqual(resumeHandle);
    await act(async () => {
      await result.current.resume();
    });

    expect(resume).toHaveBeenCalledOnce();
    expect(resume.mock.calls[0]?.[0].handle).toEqual(resumeHandle);
    expect(result.current.messages.map((message) => message.text)).toEqual([
      "Counted 40 rows.",
    ]);
  });

  it("says so when the transport cannot rejoin it", async () => {
    const transport: AssistantTransport = {
      send: () => Promise.resolve({ text: "ok" }),
    };
    const { result } = renderHook(() =>
      useTableAssistant({
        session: useHeldSession(),
        transport,
        resumeHandle,
      })
    );

    await act(async () => {
      await result.current.resume();
    });

    expect(result.current.status).toBe("error");
    expect(result.current.errorCode).toBe("resume-unsupported");
    expect(result.current.error).toBe(
      "this transport cannot rejoin work it started"
    );
    expect(result.current.messages).toEqual([]);
  });
});
