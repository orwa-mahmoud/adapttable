import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  type MockInstance,
  vi,
} from "vitest";

import { AgUiProtocolError, runFailure } from "./aguiProtocol";
import { AiSdkProtocolError, streamFailure } from "./aiSdkProtocol";
import type { AssistantTransport } from "./assistantContracts";
import { createTableAssistant } from "./assistantStore";
import { assistantHttpTransport } from "./http";
import type { AgentHttpClientOptions } from "./httpWire";
import { createAgentSession } from "./session";
import type { AgentObservation } from "./types";

const OBSERVATION: AgentObservation = {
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
  hasSearch: false,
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
};

function assistant(transport: AssistantTransport) {
  return createTableAssistant({
    session: createAgentSession({
      observe: () => OBSERVATION,
      apply: { setPage: vi.fn() },
    }),
    transport,
  });
}
const http = (extra: Partial<AgentHttpClientOptions>) =>
  assistant(
    assistantHttpTransport({ endpoint: "https://agent.example/turn", ...extra })
  );
const answering = (response: () => Response) =>
  http({ fetch: () => Promise.resolve(response()) });
const failing = (cause: Error) =>
  assistant({ send: () => Promise.reject(cause) });

let report: MockInstance<typeof console.error>;
beforeEach(() => {
  report = vi.spyOn(console, "error").mockImplementation(() => undefined);
});
afterEach(() => {
  report.mockRestore();
  vi.useRealTimers();
});

describe("a request the backend refuses", () => {
  it("carries the code a panel has a sentence for, and gives the host the full error", async () => {
    const body = "x".repeat(400);
    const store = answering(() => new Response(body, { status: 400 }));
    await store.send("sort by salary");
    expect(store.getState()).toMatchObject({
      status: "error",
      errorCode: "request-failed",
      draft: "",
    });
    expect(store.getState().error).toMatch(/^agent HTTP 400: x+$/);
    expect(report).toHaveBeenCalledExactlyOnceWith(
      expect.any(String),
      expect.objectContaining({ cause: { status: 400, body } })
    );
  });

  it("says the same when the connection opens", async () => {
    const store = answering(() => new Response(null, { status: 401 }));
    store.connect();
    await vi.waitFor(() => expect(store.getState().status).toBe("error"));
    expect(store.getState().errorCode).toBe("request-failed");
  });

  it.each([
    ["no JSON", () => new Response("<html>")],
    ["an empty reply", () => new Response("")],
    ["a reply that is not the protocol", () => new Response("[]")],
  ])("says the same for %s", async (_name, response) => {
    const store = answering(response);
    await store.send("sort by salary");
    expect(store.getState().errorCode).toBe("request-failed");
  });

  it("keeps the network's own error as the cause", async () => {
    const offline = new TypeError("Failed to fetch");
    const store = http({ fetch: () => Promise.reject(offline) });
    await store.send("sort by salary");
    expect(store.getState().errorCode).toBe("request-failed");
    expect(report).toHaveBeenCalledExactlyOnceWith(
      expect.any(String),
      expect.objectContaining({ cause: offline })
    );
  });

  it("says the same when a host's own request runs out of time", async () => {
    vi.useFakeTimers();
    const store = http({
      timeoutMs: 10,
      request: () => new Promise(() => undefined),
    });
    const sent = store.send("sort by salary");
    await vi.advanceTimersByTimeAsync(10);
    await sent;
    expect(store.getState().errorCode).toBe("request-failed");
  });

  it("clears the code when the next failure has none", async () => {
    let cause: Error = new AgUiProtocolError("run-incomplete", "no finish");
    const store = assistant({ send: () => Promise.reject(cause) });
    await store.send("one");
    expect(store.getState().errorCode).toBe("request-failed");
    cause = new Error("You have no questions left today.");
    await store.send("two");
    expect(store.getState().errorCode).toBeUndefined();
  });
});

describe("a failure somebody worded for the reader", () => {
  it.each([
    ["request", { request: () => Promise.reject(new Error("Sign in again.")) }],
    ["headers", { headers: () => Promise.reject(new Error("Sign in again.")) }],
  ])("shows what the host's own %s callback says", async (_name, extra) => {
    const store = http(extra);
    await store.send("sort by salary");
    expect(store.getState()).toMatchObject({
      error: "Sign in again.",
      errorCode: undefined,
    });
    expect(report).not.toHaveBeenCalled();
  });

  it.each([
    [runFailure({ type: "RUN_ERROR", message: "Slow down." }), undefined],
    [runFailure({ type: "RUN_ERROR" }), "request-failed"],
    [streamFailure({ type: "error", errorText: "Slow down." }), undefined],
    [streamFailure({ type: "error" }), "request-failed"],
    [new AiSdkProtocolError("malformed-part", "no id"), "request-failed"],
  ])("tells a worded failure from a bare one: %s", async (cause, code) => {
    const store = failing(cause);
    await store.send("sort by salary");
    expect(store.getState()).toMatchObject({
      error: cause.message,
      errorCode: code,
    });
  });
});
