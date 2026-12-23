import { act, cleanup, renderHook, waitFor } from "@testing-library/react";
import { type ReactNode, StrictMode } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useSpeechInput } from "./useSpeechInput";

class Recognizer {
  static readonly instances: Recognizer[] = [];
  lang = "";
  continuous = false;
  interimResults = false;
  onresult: ((event: unknown) => void) | null = null;
  onerror: ((event: { error?: string }) => void) | null = null;
  onend: (() => void) | null = null;
  start = vi.fn();
  stop = vi.fn();
  abort = vi.fn();
  constructor() {
    Recognizer.instances.push(this);
  }
}
beforeEach(() => {
  Recognizer.instances.splice(0);
  vi.stubGlobal("SpeechRecognition", Recognizer);
  vi.stubGlobal("webkitSpeechRecognition", undefined);
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});
const voice = { mode: "browser" as const, languages: ["en"] };

describe("dictation controller lifetime", () => {
  it("survives Strict Mode's effect cleanup and recovers from permission denial", () => {
    const { result, unmount } = renderHook(
      () => useSpeechInput({ voice, setDraft: vi.fn() }),
      {
        wrapper: ({ children }: { children: ReactNode }) => (
          <StrictMode>{children}</StrictMode>
        ),
      }
    );
    expect(result.current.available).toBe(true);
    act(() => result.current.start());
    expect(Recognizer.instances).toHaveLength(1);
    expect(Recognizer.instances[0]!.start).toHaveBeenCalledOnce();
    act(() => Recognizer.instances[0]!.onerror?.({ error: "not-allowed" }));
    expect(result.current.state.status).toBe("denied");
    expect(result.current.state.error).toContain("refused");
    act(() => result.current.start());
    expect(result.current.state.status).toBe("listening");
    expect(result.current.state.error).toBeUndefined();
    unmount();
    expect(Recognizer.instances.at(-1)!.abort).toHaveBeenCalled();
  });

  it("releases disabled voice and creates a fresh recognizer when re-enabled", () => {
    const setDraft = vi.fn();
    const { result, rerender } = renderHook(
      ({ enabled }) =>
        useSpeechInput({ voice: enabled ? voice : undefined, setDraft }),
      { initialProps: { enabled: true } }
    );
    act(() => result.current.start());
    const first = Recognizer.instances[0]!;
    rerender({ enabled: false });
    expect(first.abort).toHaveBeenCalledOnce();
    expect(result.current.available).toBe(false);
    expect(result.current.state.status).toBe("unsupported");
    rerender({ enabled: true });
    act(() => result.current.start());
    expect(Recognizer.instances).toHaveLength(2);
    expect(result.current.state.status).toBe("listening");
    expect(setDraft).not.toHaveBeenCalled();
  });

  it("keeps equal offered languages stable and follows changed language configuration", () => {
    const { result, rerender } = renderHook(
      ({ language }) =>
        useSpeechInput({
          voice: { mode: "browser", languages: [language] },
          setDraft: vi.fn(),
        }),
      { initialProps: { language: "en" } }
    );
    act(() => result.current.start());
    const first = Recognizer.instances[0]!;
    rerender({ language: "en" });
    expect(first.abort).not.toHaveBeenCalled();
    expect(result.current.state.status).toBe("listening");
    rerender({ language: "fr" });
    expect(first.abort).toHaveBeenCalledOnce();
    act(() => result.current.start());
    expect(Recognizer.instances.at(-1)!.lang).toBe("fr");
  });

  it("uses the latest draft callback and releases listening when changing language", () => {
    const firstDraft = vi.fn(),
      nextDraft = vi.fn();
    const { result, rerender } = renderHook(
      ({ setDraft }) =>
        useSpeechInput({
          voice: { mode: "browser", languages: ["en", "fr"] },
          setDraft,
        }),
      { initialProps: { setDraft: firstDraft } }
    );
    act(() => result.current.start());
    const recognition = Recognizer.instances[0]!;
    rerender({ setDraft: nextDraft });
    act(() =>
      recognition.onresult?.({
        resultIndex: 0,
        results: [{ isFinal: true, 0: { transcript: "Recovered words" } }],
      })
    );
    expect(nextDraft).toHaveBeenCalledWith("Recovered words");
    expect(firstDraft).not.toHaveBeenCalled();
    act(() => result.current.stop());
    expect(recognition.stop).toHaveBeenCalled();
    act(() => result.current.setLanguage("fr"));
    expect(result.current.state.language).toBe("fr");
    act(() => result.current.start());
    expect(Recognizer.instances.at(-1)!.lang).toBe("fr");
  });

  it("renders on the server without constructing a recognizer", () => {
    function Probe() {
      const input = useSpeechInput({ voice, setDraft: vi.fn() });
      return (
        <output>
          {input.available ? "Voice available" : "Typed input available"}
        </output>
      );
    }
    expect(renderToString(<Probe />)).toContain("Typed input available");
    expect(Recognizer.instances).toHaveLength(0);
  });

  it("leaves voice unavailable when no browser recognizer exists", () => {
    vi.stubGlobal("SpeechRecognition", undefined);
    const { result } = renderHook(() =>
      useSpeechInput({ voice: {}, locale: "ar", setDraft: vi.fn() })
    );
    expect(result.current.available).toBe(false);
    expect(result.current.languages).toEqual(["ar"]);
    act(() => {
      result.current.start();
      result.current.stop();
    });
    expect(Recognizer.instances).toHaveLength(0);
  });
});

/** The browser's recorder, driven by hand: one chunk, delivered on stop. */
class Recorder {
  static readonly instances: Recorder[] = [];
  state = "inactive";
  mimeType = "audio/webm;codecs=opus";
  ondataavailable: ((event: { data: Blob }) => void) | null = null;
  onstop: (() => void) | null = null;
  constructor() {
    Recorder.instances.push(this);
  }
  start() {
    this.state = "recording";
  }
  stop() {
    this.state = "inactive";
    this.ondataavailable?.({ data: new Blob(["sound"]) });
    this.onstop?.();
  }
}

describe("recording for a backend", () => {
  const backend = { mode: "backend" as const, languages: ["en"] };
  beforeEach(() => {
    Recorder.instances.splice(0);
    vi.stubGlobal("MediaRecorder", Recorder);
  });

  it("says the microphone was refused and sends no clip", async () => {
    vi.stubGlobal("navigator", {
      mediaDevices: {
        getUserMedia: () => Promise.reject(new Error("NotAllowedError")),
      },
    });
    const onClip = vi.fn();
    const { result } = renderHook(() =>
      useSpeechInput({ voice: backend, setDraft: vi.fn(), onClip })
    );
    act(() => result.current.start());
    await waitFor(() => expect(result.current.state.status).toBe("denied"));
    expect(result.current.state.error).toContain("refused");
    act(() => result.current.stop());
    expect(onClip).not.toHaveBeenCalled();
  });

  it("offers no recording when the browser has no microphone", () => {
    vi.stubGlobal("navigator", {});
    const { result } = renderHook(() =>
      useSpeechInput({ voice: backend, setDraft: vi.fn() })
    );
    expect(result.current.available).toBe(false);
    act(() => result.current.start());
    expect(result.current.state.status).toBe("unsupported");
    expect(Recorder.instances).toHaveLength(0);
  });

  it("hands the clip to the callback of the latest render", async () => {
    const stopTrack = vi.fn();
    vi.stubGlobal("navigator", {
      mediaDevices: {
        getUserMedia: () =>
          Promise.resolve({ getTracks: () => [{ stop: stopTrack }] }),
      },
    });
    const firstClip = vi.fn(),
      nextClip = vi.fn(),
      setDraft = vi.fn();
    const { result, rerender } = renderHook(
      ({ onClip }) => useSpeechInput({ voice: backend, setDraft, onClip }),
      { initialProps: { onClip: firstClip } }
    );
    act(() => result.current.start());
    await waitFor(() => expect(Recorder.instances[0]?.state).toBe("recording"));
    rerender({ onClip: nextClip });
    act(() => result.current.stop());
    expect(result.current.state.status).toBe("processing");
    await waitFor(() => expect(result.current.state.status).toBe("idle"));
    expect(nextClip).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({
        mimeType: "audio/webm",
        base64: btoa("sound"),
      })
    );
    expect(firstClip).not.toHaveBeenCalled();
    expect(setDraft).not.toHaveBeenCalled();
    expect(stopTrack).toHaveBeenCalledOnce();
  });
});
