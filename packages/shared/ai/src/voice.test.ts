import { afterEach, describe, expect, it, vi } from "vitest";

import {
  createSpeechInput,
  readRememberedLanguage,
  rememberLanguage,
} from "./voice";

interface FakeRecognition {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  start: () => void;
  stop: () => void;
  abort: () => void;
  onresult: ((event: unknown) => void) | null;
  onerror: ((event: { error?: string }) => void) | null;
  onend: (() => void) | null;
}

const scope = globalThis as Record<string, unknown>;

const PATCHED = [
  "SpeechRecognition",
  "webkitSpeechRecognition",
  "MediaRecorder",
  "navigator",
  "localStorage",
] as const;

const saved = new Map<string, PropertyDescriptor | undefined>(
  PATCHED.map((key) => [key, Object.getOwnPropertyDescriptor(globalThis, key)])
);

/**
 * Install a global the browser owns.
 *
 * `navigator` is a getter-only property on the real global, so a plain
 * assignment throws. Defining it is how a test stands in for one, and how it
 * puts the real one back afterwards.
 */
function setGlobal(key: string, value: unknown): void {
  Object.defineProperty(globalThis, key, {
    value,
    configurable: true,
    writable: true,
  });
}

afterEach(() => {
  for (const key of PATCHED) {
    const descriptor = saved.get(key);
    if (descriptor) Object.defineProperty(globalThis, key, descriptor);
    else delete scope[key];
  }
});

/** A recognizer the test drives by hand. */
function installRecognizer(): { live: () => FakeRecognition | undefined } {
  let made: FakeRecognition | undefined;
  // Returning an object from a constructor is what `new` hands back, so the
  // fake is built as a value the test already holds rather than assembled
  // onto an instance it then has to reach back for.
  setGlobal("SpeechRecognition", function Recognition(): FakeRecognition {
    made = {
      lang: "",
      continuous: false,
      interimResults: false,
      start: vi.fn(),
      stop: vi.fn(),
      abort: vi.fn(),
      onresult: null,
      onerror: null,
      onend: null,
    };
    return made;
  });
  return { live: () => made };
}

/** What the browser hands an `onresult` listener. */
function heard(transcript: string): unknown {
  return {
    resultIndex: 0,
    results: {
      length: 1,
      0: { isFinal: false, 0: { transcript } },
    },
  };
}

describe("dictating into the draft", () => {
  it("writes what it hears to the draft, and never sends", () => {
    const recognizer = installRecognizer();
    const onDraft = vi.fn();
    const input = createSpeechInput({ languages: ["en-GB"], onDraft });
    input.start();

    recognizer.live()?.onresult?.(heard("show active rows"));

    // A draft, not a turn: a misheard sentence is a typo the reader fixes.
    expect(onDraft).toHaveBeenCalledWith("show active rows");
    expect(input.getState().status).toBe("listening");
  });

  it("listens in the language it was given", () => {
    const recognizer = installRecognizer();
    const input = createSpeechInput({ languages: ["fr-FR", "en-GB"] });
    input.start();

    expect(recognizer.live()?.lang).toBe("fr-FR");
    expect(input.getState().language).toBe("fr-FR");
  });

  it("takes a remembered language over the first one offered", () => {
    installRecognizer();
    const input = createSpeechInput({
      languages: ["fr-FR", "en-GB"],
      initialLanguage: "en-GB",
    });

    expect(input.getState().language).toBe("en-GB");
  });

  it("changes language for the next utterance, not mid-sentence", () => {
    const recognizer = installRecognizer();
    const input = createSpeechInput({ languages: ["fr-FR", "en-GB"] });
    input.start();
    input.setLanguage("en-GB");

    // The live recognizer keeps what it was started with; changing it now
    // would throw away what it has already heard.
    expect(recognizer.live()?.lang).toBe("fr-FR");
    expect(input.getState().language).toBe("en-GB");
    input.stop();
    input.start();
    expect(recognizer.live()?.lang).toBe("en-GB");
  });

  it("keeps listening when the recognizer before it ends late", () => {
    const { live } = installRecognizer();
    const drafts: string[] = [];
    const speech = createSpeechInput({ onDraft: (text) => drafts.push(text) });
    speech.start();
    const first = live()!;
    speech.stop();
    speech.start();
    const second = live()!;
    expect(second).not.toBe(first);
    first.onresult?.({
      resultIndex: 0,
      results: { length: 1, 0: { isFinal: true, 0: { transcript: "old" } } },
    });
    first.onerror?.({ error: "aborted" });
    first.onend?.();
    expect(speech.getState().status).toBe("listening");
    expect(drafts).toEqual([]);
    speech.dispose();
    expect(second.abort).toHaveBeenCalledOnce();
  });

  it("goes back to idle when the recognizer ends", () => {
    const recognizer = installRecognizer();
    const input = createSpeechInput();
    input.start();
    recognizer.live()?.onend?.();

    expect(input.getState().status).toBe("idle");
  });
});

describe("when it cannot listen", () => {
  it("says so rather than being drawn and failing", () => {
    delete scope.SpeechRecognition;
    delete scope.webkitSpeechRecognition;
    const input = createSpeechInput();

    expect(input.supported()).toBe(false);
    input.start();
    expect(input.getState().status).toBe("unsupported");
  });

  it("reports a refusal out loud", () => {
    const recognizer = installRecognizer();
    const input = createSpeechInput();
    input.start();
    recognizer.live()?.onerror?.({ error: "not-allowed" });

    // A silent no-op leaves the reader pressing a button that does nothing.
    expect(input.getState().status).toBe("denied");
    expect(input.getState().error).toMatch(/refused/);
  });

  it("keeps any other failure distinguishable from a refusal", () => {
    const recognizer = installRecognizer();
    const input = createSpeechInput();
    input.start();
    recognizer.live()?.onerror?.({ error: "network" });

    expect(input.getState().status).toBe("error");
    expect(input.getState().error).toBe("network");
  });
});

describe("recording for a backend", () => {
  it("reports unsupported where nothing can record", () => {
    delete scope.MediaRecorder;
    const input = createSpeechInput({ mode: "backend" });

    expect(input.supported()).toBe(false);
    input.start();
    expect(input.getState().status).toBe("unsupported");
  });

  it("hands the clip over once, with its duration", async () => {
    const track = { stop: vi.fn() };
    setGlobal("navigator", {
      mediaDevices: {
        getUserMedia: () => Promise.resolve({ getTracks: () => [track] }),
      },
    });
    let live: Record<string, unknown> | undefined;
    setGlobal("MediaRecorder", function Recorder(): Record<string, unknown> {
      const made: Record<string, unknown> = {
        state: "recording",
        mimeType: "audio/webm;codecs=opus",
        start: vi.fn(),
        ondataavailable: null,
        onstop: null,
      };
      // Stopping is what fires `onstop` in a real recorder, and the handler
      // the code under test installs is the whole point of this fake.
      made.stop = vi.fn(() => {
        (made.onstop as (() => void) | null)?.();
      });
      live = made;
      return made;
    });

    const onClip = vi.fn();
    const input = createSpeechInput({ mode: "backend", onClip });
    input.start();
    await new Promise((resolve) => setTimeout(resolve, 0));

    (live?.ondataavailable as ((e: { data: Blob }) => void) | null)?.({
      data: new Blob(["abc"], { type: "audio/webm" }),
    });
    input.stop();
    await new Promise((resolve) => setTimeout(resolve, 0));

    expect(onClip).toHaveBeenCalledTimes(1);
    const clip = onClip.mock.calls[0]?.[0] as {
      mimeType: string;
      base64: string;
      durationMs: number;
    };
    // The codec parameter is dropped: the wire enumerates media types.
    expect(clip.mimeType).toBe("audio/webm");
    expect(clip.base64.length).toBeGreaterThan(0);
    expect(clip.durationMs).toBeGreaterThanOrEqual(0);
    // The microphone is released, not left running.
    expect(track.stop).toHaveBeenCalled();
  });

  it("records nothing when stopped while the browser asks for the microphone", async () => {
    let grant!: (stream: unknown) => void;
    const track = { stop: vi.fn() };
    setGlobal("navigator", {
      language: "en-US",
      mediaDevices: {
        getUserMedia: () =>
          new Promise((resolve) => {
            grant = resolve;
          }),
      },
    });
    const made = vi.fn();
    setGlobal("MediaRecorder", function Recorder() {
      made();
      return { start: vi.fn(), stop: vi.fn(), state: "recording" };
    });
    const speech = createSpeechInput({ mode: "backend" });
    speech.start();
    speech.stop();
    expect(speech.getState().status).toBe("idle");
    grant({ getTracks: () => [track] });
    await Promise.resolve();
    expect(track.stop).toHaveBeenCalledOnce();
    expect(made).not.toHaveBeenCalled();
    expect(speech.getState().status).toBe("idle");
  });

  it("keeps a new recording listening while the last clip is read", async () => {
    let read!: (bytes: ArrayBuffer) => void;
    const recorders: { state: string; onstop: (() => void) | null }[] = [];
    vi.spyOn(Blob.prototype, "arrayBuffer").mockImplementation(
      () =>
        new Promise((resolve) => {
          read = resolve;
        })
    );
    setGlobal("navigator", {
      language: "en-US",
      mediaDevices: {
        getUserMedia: () =>
          Promise.resolve({ getTracks: () => [{ stop: vi.fn() }] }),
      },
    });
    setGlobal("MediaRecorder", function Recorder() {
      const live = {
        state: "recording",
        mimeType: "audio/webm",
        onstop: null as (() => void) | null,
        start: vi.fn(),
        stop: () => {
          live.state = "inactive";
          live.onstop?.();
        },
      };
      recorders.push(live);
      return live;
    });
    const onClip = vi.fn();
    const speech = createSpeechInput({ mode: "backend", onClip });
    speech.start();
    await Promise.resolve();
    speech.stop();
    expect(speech.getState().status).toBe("processing");
    speech.start();
    await Promise.resolve();
    expect(recorders).toHaveLength(2);
    read(new ArrayBuffer(1));
    await vi.waitFor(() => expect(onClip).toHaveBeenCalledOnce());
    expect(speech.getState().status).toBe("listening");
    vi.restoreAllMocks();
  });

  it("reports a refused microphone", async () => {
    setGlobal("navigator", {
      mediaDevices: { getUserMedia: () => Promise.reject(new Error("no")) },
    });
    setGlobal("MediaRecorder", function Recorder() {
      /* never reached */
    });

    const input = createSpeechInput({ mode: "backend" });
    input.start();
    await new Promise((resolve) => setTimeout(resolve, 0));

    expect(input.getState().status).toBe("denied");
  });

  it("closes the microphone and reports an error when recording cannot start", async () => {
    const track = { stop: vi.fn() };
    setGlobal("navigator", {
      mediaDevices: {
        getUserMedia: () => Promise.resolve({ getTracks: () => [track] }),
      },
    });
    setGlobal("MediaRecorder", function Recorder() {
      throw new Error("NotSupportedError");
    });

    const input = createSpeechInput({ mode: "backend" });
    input.start();
    await new Promise((resolve) => setTimeout(resolve, 0));

    expect(input.getState()).toMatchObject({
      status: "error",
      error: "the recording could not start",
    });
    expect(track.stop).toHaveBeenCalledTimes(1);
  });
});

describe("disposal", () => {
  it("aborts rather than delivering one last result", () => {
    const recognizer = installRecognizer();
    const onDraft = vi.fn();
    const input = createSpeechInput({ onDraft });
    input.start();
    const live = recognizer.live();
    input.dispose();

    expect(live?.abort).toHaveBeenCalled();
    live?.onresult?.(heard("too late"));
    expect(onDraft).not.toHaveBeenCalled();
  });

  it("is idempotent and notifies nobody afterwards", () => {
    installRecognizer();
    const input = createSpeechInput();
    const listener = vi.fn();
    input.subscribe(listener);
    input.dispose();
    listener.mockClear();

    expect(() => {
      input.dispose();
    }).not.toThrow();
    input.start();
    expect(listener).not.toHaveBeenCalled();
  });
});

describe("remembering a language", () => {
  it("keeps and reads a choice", () => {
    const store = new Map<string, string>();
    setGlobal("localStorage", {
      getItem: (key: string) => store.get(key) ?? null,
      setItem: (key: string, value: string) => store.set(key, value),
    });

    rememberLanguage("de-DE");
    expect(readRememberedLanguage()).toBe("de-DE");
  });

  it("survives a browser that refuses storage", () => {
    setGlobal("localStorage", {
      getItem: () => {
        throw new Error("blocked");
      },
      setItem: () => {
        throw new Error("blocked");
      },
    });

    // Refusing to store a preference must not break dictation.
    expect(() => {
      rememberLanguage("de-DE");
    }).not.toThrow();
    expect(readRememberedLanguage()).toBeUndefined();
  });
});

describe("what dictation falls back to", () => {
  it("offers the browser's own language when the host named none", () => {
    installRecognizer();
    setGlobal("navigator", { language: "de-DE" });

    const input = createSpeechInput();

    // A host that names no languages gets the reader's, not a hardcoded one.
    expect(input.getState().language).toBe("de-DE");
  });

  it("falls back to en-US when the browser will not say", () => {
    installRecognizer();
    setGlobal("navigator", {});

    expect(createSpeechInput().getState().language).toBe("en-US");
  });

  it("ignores a language change to the one already set", () => {
    installRecognizer();
    const input = createSpeechInput({ languages: ["fr-FR", "en-GB"] });
    const seen = vi.fn();
    input.subscribe(seen);

    input.setLanguage("fr-FR");

    // Nothing moved, so no surface is asked to redraw.
    expect(seen).not.toHaveBeenCalled();
  });

  it("joins every result a recognizer reports, not only the last", () => {
    const recognizer = installRecognizer();
    const onDraft = vi.fn();
    const input = createSpeechInput({ onDraft });
    input.start();

    recognizer.live()?.onresult?.({
      resultIndex: 0,
      results: {
        length: 2,
        0: { 0: { transcript: "show " } },
        1: { 0: { transcript: "active rows" } },
      },
    });

    expect(onDraft).toHaveBeenCalledWith("show active rows");
  });

  it("survives a result with nothing in it", () => {
    const recognizer = installRecognizer();
    const onDraft = vi.fn();
    const input = createSpeechInput({ onDraft });
    input.start();

    recognizer.live()?.onresult?.({
      resultIndex: 0,
      results: { length: 1, 0: {} },
    });

    expect(onDraft).toHaveBeenCalledWith("");
    expect(input.getState().status).toBe("listening");
  });
});

describe("a browser that refuses storage", () => {
  it("remembers nothing rather than breaking dictation", () => {
    setGlobal("localStorage", {
      getItem: () => {
        throw new Error("storage is blocked");
      },
      setItem: () => {
        throw new Error("storage is blocked");
      },
    });

    expect(readRememberedLanguage()).toBeUndefined();
    expect(() => {
      rememberLanguage("fr-FR");
    }).not.toThrow();
  });

  it("remembers nothing when there is no storage at all", () => {
    setGlobal("localStorage", undefined);

    expect(readRememberedLanguage()).toBeUndefined();
    expect(() => {
      rememberLanguage("fr-FR");
    }).not.toThrow();
  });
});
