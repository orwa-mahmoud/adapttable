/**
 * A language ships as two halves: the table's strings, and the assistant's.
 * Together they are the complete preset, and each loads on its own.
 */
import { ASSISTANT_LABELS } from "@adapttable/core/binding";
import { describe, expect, it } from "vitest";

import { getLabels, locales } from "./getLabels";
import { loadAssistantLabels } from "./loadAssistantLabels";
import { loadTableLabels } from "./loadTableLabels";

const ASSISTANT_KEYS = new Set(Object.keys(ASSISTANT_LABELS));
const TAGS = Object.keys(locales);

describe("the two halves of a language", () => {
  it.each(TAGS)(
    "%s: the assistant half holds the assistant group",
    async (tag) => {
      const assistant = await loadAssistantLabels(tag);
      expect(new Set(Object.keys(assistant ?? {}))).toEqual(ASSISTANT_KEYS);
    }
  );

  it.each(TAGS)("%s: the table half holds every other string", async (tag) => {
    const table = await loadTableLabels(tag);
    const expected = Object.keys(getLabels(tag)).filter(
      (key) => !ASSISTANT_KEYS.has(key)
    );
    expect(new Set(Object.keys(table ?? {}))).toEqual(new Set(expected));
  });

  it.each(TAGS)("%s: the halves together are the preset", async (tag) => {
    const [table, assistant] = await Promise.all([
      loadTableLabels(tag),
      loadAssistantLabels(tag),
    ]);
    expect({ ...table, ...assistant }).toEqual(getLabels(tag));
  });

  it("resolves regional tags and scripts the way getLabels does", async () => {
    expect(await loadTableLabels("ar-EG")).toBe(await loadTableLabels("ar"));
    expect(await loadAssistantLabels("zh-Hant-HK")).toBe(
      await loadAssistantLabels("zh-TW")
    );
    expect((await loadTableLabels("pt-BR"))?.search).toBe(
      getLabels("pt").search
    );
  });

  it("resolves an unknown language to undefined", async () => {
    expect(await loadTableLabels("sw")).toBeUndefined();
    expect(await loadAssistantLabels("sw")).toBeUndefined();
    expect(await loadTableLabels("sw", [loadAssistantLabels])).toBeUndefined();
  });
});

describe("loading a table's strings with its features' own", () => {
  it("returns the complete preset when the assistant's loader rides along", async () => {
    const labels = await loadTableLabels("de", [loadAssistantLabels]);
    expect(labels).toEqual(getLabels("de"));
  });

  it("starts every loader before any of them settles", async () => {
    const started: string[] = [];
    let release: () => void = () => undefined;
    const held = new Promise<void>((resolve) => {
      release = resolve;
    });
    const slow = async (locale: string) => {
      started.push(`slow:${locale}`);
      await held;
      return { assistantTitle: "first" };
    };
    const other = (locale: string) => {
      started.push(`other:${locale}`);
      return Promise.resolve({ assistantSend: "second" });
    };
    const pending = loadTableLabels("fr", [slow, other]);
    await Promise.resolve();
    expect(started).toEqual(["slow:fr", "other:fr"]);
    release();
    const labels = await pending;
    expect(labels?.assistantTitle).toBe("first");
    expect(labels?.assistantSend).toBe("second");
    expect(labels?.search).toBe(getLabels("fr").search);
  });

  it("skips a feature that has no strings for the language", async () => {
    const none = () => Promise.resolve(undefined);
    const labels = await loadTableLabels("it", [none]);
    expect(labels).toEqual(await loadTableLabels("it"));
  });

  it("rejects when a feature's strings fail to load", async () => {
    const broken = () => Promise.reject(new Error("assistant chunk failed"));
    await expect(loadTableLabels("de", [broken])).rejects.toThrow(
      "assistant chunk failed"
    );
  });
});
