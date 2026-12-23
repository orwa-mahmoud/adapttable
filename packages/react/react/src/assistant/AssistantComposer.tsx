/**
 * The composer, and the one keyboard contract the panel owns.
 *
 * Enter sends and Shift+Enter starts a line. The exception that matters is an
 * IME: while a Japanese, Chinese or Korean reader is composing, Enter is
 * choosing a candidate, and treating it as Send would post a half-written
 * word. `isComposing` is the only reliable signal for that, so it is checked
 * before anything else.
 */

import { type TableLabels } from "@adapttable/core";
import {
  ASSISTANT_LABELS,
  resolveFeatureLabels,
} from "@adapttable/core/binding";
import type { KeyboardEvent, ReactElement } from "react";

import { LiveRegion } from "../a11y/LiveRegion";
import { ExamplesIcon, MicIcon, SendIcon, StopIcon } from "./assistantIcons";
import type {
  TableAssistantMenuItem,
  TableAssistantSlots,
} from "./assistantSlots";
import { assistantIsBusy, assistantIsUsable } from "./assistantView";
import type { SpeechInputHandle } from "./speechView";

const ASSISTANT_GROUPS = [ASSISTANT_LABELS] as const;

/** Props for {@link AssistantComposer}. @internal */
export interface AssistantComposerProps {
  readonly slots: TableAssistantSlots;
  readonly labels: TableLabels | undefined;
  readonly status: string;
  /** Whether a turn is in flight. Falls back to the status when absent. */
  readonly busy?: boolean;
  readonly draft: string;
  readonly setDraft: (draft: string) => void;
  readonly onSend: () => void;
  readonly onStop: () => void;
  /** Dictation, when the host turned it on and this browser can do it. */
  readonly speech?: SpeechInputHandle;
  /**
   * The examples this table can run right now, for the composer's own menu.
   *
   * Absent once a kit supplies no menu, or once there is nothing eligible —
   * the chrome falls back to its disclosure rather than drawing an empty one.
   */
  readonly examples?: {
    readonly label: string;
    readonly items: readonly TableAssistantMenuItem[];
    readonly onSelect: (id: string) => void;
  };
  /**
   * The assistant asked something and waits. The question is answered here, in
   * the one box the panel has, so the box and its button say "answer".
   */
  readonly answering?: boolean;
  /**
   * Hold the composer at the bottom while the conversation scrolls. Right for
   * a window or sheet, which scroll inside themselves; an inline panel scrolls
   * with the page, where a sticky composer would float over the messages.
   */
  readonly sticky?: boolean;
}

/** What the box and its send button say: a new question, or an answer. */
function composerCopy(
  copy: Readonly<typeof ASSISTANT_LABELS>,
  answering: boolean
): Readonly<Record<"label" | "placeholder" | "send", string>> {
  if (answering)
    return {
      label: copy.assistantAnswerLabel,
      placeholder: copy.assistantAnswerPlaceholder,
      send: copy.assistantAnswerSend,
    };
  return {
    label: copy.assistantPlaceholder,
    placeholder: copy.assistantPlaceholder,
    send: copy.assistantSend,
  };
}

/** The bottom composer, sticky where its surface scrolls. @internal */
export function AssistantComposer({
  slots,
  labels,
  status,
  busy: busyProp,
  draft,
  setDraft,
  onSend,
  onStop,
  speech,
  examples,
  answering = false,
  sticky = true,
}: AssistantComposerProps): ReactElement {
  // A parked approval is still a turn: the host says so with `busy`, and
  // without it the status is the only signal there is.
  const busy = busyProp ?? assistantIsBusy(status);
  const usable = assistantIsUsable(status);
  const Composer = slots.Composer;
  const Button = slots.Button;
  const LanguageChip = slots.LanguageChip;
  const Menu = slots.Menu;
  const listening = speech?.state.status === "listening";
  const copy = resolveFeatureLabels(labels, ASSISTANT_GROUPS);
  const micLabel = listening
    ? copy.assistantVoiceStop
    : copy.assistantVoiceStart;
  const box = composerCopy(copy, answering);
  // A chip for one language is a question with one answer.
  const showChip =
    speech?.available === true &&
    speech.languages.length > 1 &&
    LanguageChip !== undefined;

  const onKeyDown = (event: KeyboardEvent<HTMLElement>): void => {
    if (event.key !== "Enter") return;
    // Mid-composition Enter belongs to the IME, not to Send.
    if (event.nativeEvent.isComposing) return;
    if (event.shiftKey) return;
    event.preventDefault();
    if (!busy) onSend();
  };

  return (
    <div
      data-adapttable-part="assistant-composer"
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "stretch",
        gap: "0.35em",
        padding: "0.35em 0.35em 0.35em 0.6em",
        borderRadius: "1.1em",
        border: "1px solid currentColor",
        borderColor: "color-mix(in srgb, currentColor 22%, transparent)",
        background: "color-mix(in srgb, currentColor 3%, transparent)",
        ...(sticky ? { position: "sticky", insetBlockEnd: 0 } : {}),
        flexShrink: 0,
      }}
    >
      <div
        data-adapttable-part="assistant-composer-controls"
        style={{
          display: "flex",
          alignItems: "flex-end",
          gap: "0.35em",
          minWidth: 0,
        }}
      >
        {/* Announced once when it starts, not on every interim result: a screen
          reader repeating every word heard is unusable. */}
        <LiveRegion part="assistant-voice-status">
          {listening ? copy.assistantVoiceListening : ""}
        </LiveRegion>
        {/* Where a reader looks when they do not know what to type. It leads the
          row rather than trailing it: the actions on the other end are what
          they press once they have written something. */}
        {Menu && examples && examples.items.length > 0 ? (
          <Menu
            label={examples.label}
            part="assistant-examples-menu"
            icon={<ExamplesIcon />}
            disabled={!usable}
            items={examples.items}
            onSelect={examples.onSelect}
            maxHeight="min(22em, 50vh)"
          />
        ) : null}
        {/* The input takes the room that is left. Without `minWidth: 0` a
          textarea's intrinsic width wins the flex negotiation and pushes Send
          off the end of a 400px window. */}
        <span
          data-adapttable-part="assistant-input-container"
          style={{ flex: "1 1 auto", minWidth: 0, display: "flex" }}
        >
          <Composer
            label={box.label}
            placeholder={box.placeholder}
            part="assistant-input"
            value={draft}
            disabled={!usable}
            onChange={setDraft}
            onKeyDown={onKeyDown}
          />
        </span>
        {showChip && LanguageChip ? (
          <LanguageChip
            label={copy.assistantVoiceLanguage}
            value={speech.state.language}
            options={speech.languages.map((value) => ({ value, label: value }))}
            part="assistant-voice-language"
            disabled={listening}
            onChange={speech.setLanguage}
          />
        ) : null}
        {speech?.available ? (
          <Button
            label={micLabel}
            tooltip={micLabel}
            part="assistant-voice"
            variant={listening ? "primary" : "subtle"}
            icon={<MicIcon listening={listening} />}
            iconOnly
            disabled={!usable}
            onClick={listening ? speech.stop : speech.start}
          />
        ) : null}
        {busy ? (
          <Button
            label={copy.assistantStop}
            tooltip={copy.assistantStop}
            part="assistant-stop"
            variant="secondary"
            icon={<StopIcon />}
            iconOnly
            onClick={onStop}
          />
        ) : (
          <Button
            label={box.send}
            tooltip={box.send}
            part="assistant-send"
            variant="primary"
            icon={<SendIcon />}
            iconOnly
            disabled={!usable || draft.trim() === ""}
            onClick={onSend}
          />
        )}
      </div>
      {speech?.state.error ? (
        <p
          data-adapttable-part="assistant-voice-error"
          role="alert"
          style={{ margin: 0, minWidth: 0, overflowWrap: "anywhere" }}
        >
          {speech.state.error}
        </p>
      ) : null}
    </div>
  );
}
