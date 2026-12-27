/**
 * Dictation when something goes wrong, or when the panel closes first: the
 * reader is told what happened, and the microphone never stays open.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { createSpeechInput } from "./voice";

/** A browser recognizer the test drives by hand. */
class Recognizer {
  static readonly made: Recognizer[] = [];
  onresult: ((event: unknown) => void) | null = null;
  onerror: ((event: { error?: string }) => void) | null = null;
  onend: (() => void) | null = null;
  start = vi.fn();
  stop = vi.fn();
  abort = vi.fn();
  constructor() {
    Recognizer.made.push(this);
  }
}

/** A browser recorder that delivers its chunk when it stops. */
class Recorder {
  static readonly made: Recorder[] = [];
  state = "inactive";
  mimeType = "audio/webm";
  ondataavailable: ((event: { data: Blob }) => void) | null = null;
  onstop: (() => void) | null = null;
  constructor() {
    Recorder.made.push(this);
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

/** A microphone the test grants, and the track it hands out. */
function microphone() {
  let grant: (() => void) | undefined;
  const track = { stop: vi.fn() };
  vi.stubGlobal("navigator", {
    mediaDevices: {
      getUserMedia: () =>
        new Promise((resolve) => {
          grant = () => resolve({ getTracks: () => [track] });
        }),
    },
  });
  return { track, grant: () => grant?.() };
}

const settle = () => new Promise((resolve) => setTimeout(resolve, 0));

beforeEach(() => {
  Recognizer.made.splice(0);
  Recorder.made.splice(0);
  vi.stubGlobal("SpeechRecognition", Recognizer);
  vi.stubGlobal("MediaRecorder", Recorder);
});
afterEach(() => vi.unstubAllGlobals());

describe("a recognizer that fails", () => {
  it.each([
    ["service-not-allowed", "denied", "microphone access was refused"],
    ["no-speech", "error", "no-speech"],
    [undefined, "error", "error"],
  ])("reports %s as %s", (code, status, message) => {
    const input = createSpeechInput();
    input.start();
    Recognizer.made[0]?.onerror?.(code === undefined ? {} : { error: code });
    expect(input.getState()).toMatchObject({ status, error: message });
  });

  it("keeps the failure when the recognizer ends after it", () => {
    const input = createSpeechInput();
    input.start();
    Recognizer.made[0]?.onerror?.({ error: "network" });
    Recognizer.made[0]?.onend?.();
    expect(input.getState()).toMatchObject({
      status: "error",
      error: "network",
    });
  });

  it("says nothing once the panel has closed", () => {
    const input = createSpeechInput();
    input.start();
    const before = input.getState();
    const live = Recognizer.made[0];
    input.dispose();
    live?.onerror?.({ error: "aborted" });
    live?.onend?.();
    input.setLanguage("ar");
    input.stop();
    expect(input.getState()).toBe(before);
    expect(live?.stop).not.toHaveBeenCalled();
  });
});

describe("a recording that does not reach the backend", () => {
  it("says the recording could not be read", async () => {
    const mic = microphone();
    const onClip = vi.fn();
    const input = createSpeechInput({ mode: "backend", onClip });
    input.start();
    mic.grant();
    await settle();
    vi.spyOn(Blob.prototype, "arrayBuffer").mockRejectedValue(
      new Error("gone")
    );
    input.stop();
    await vi.waitFor(() => expect(input.getState().status).toBe("error"));
    expect(input.getState().error).toBe("the recording could not be read");
    expect(onClip).not.toHaveBeenCalled();
    expect(mic.track.stop).toHaveBeenCalled();
  });

  it("releases a microphone granted after the panel closed", async () => {
    const mic = microphone();
    const listener = vi.fn();
    const input = createSpeechInput({ mode: "backend" });
    input.subscribe(listener);
    input.start();
    listener.mockClear();
    input.dispose();
    mic.grant();
    await settle();
    expect(mic.track.stop).toHaveBeenCalledOnce();
    expect(Recorder.made).toHaveLength(0);
    expect(listener).not.toHaveBeenCalled();
  });

  it("says nothing about a refusal that arrives after the panel closed", async () => {
    let refuse: ((reason: Error) => void) | undefined;
    vi.stubGlobal("navigator", {
      mediaDevices: {
        getUserMedia: () =>
          new Promise((_resolve, reject) => {
            refuse = reject;
          }),
      },
    });
    const input = createSpeechInput({ mode: "backend" });
    input.start();
    const before = input.getState();
    input.dispose();
    refuse?.(new Error("NotAllowedError"));
    await settle();
    expect(input.getState()).toBe(before);
  });

  it("drops a recording that is under way when the panel closes", async () => {
    const mic = microphone();
    const onClip = vi.fn();
    const input = createSpeechInput({ mode: "backend", onClip });
    input.start();
    mic.grant();
    await settle();
    const before = input.getState();
    input.dispose();
    await settle();
    expect(input.getState()).toBe(before);
    expect(Recorder.made[0]?.state).toBe("inactive");
    expect(mic.track.stop).toHaveBeenCalled();
    expect(onClip).not.toHaveBeenCalled();
  });

  it("drops a clip still being read when the panel closes", async () => {
    const mic = microphone();
    const onClip = vi.fn();
    const input = createSpeechInput({ mode: "backend", onClip });
    input.start();
    mic.grant();
    await settle();
    input.stop();
    expect(input.getState().status).toBe("processing");
    input.dispose();
    await settle();
    expect(onClip).not.toHaveBeenCalled();
  });
});
