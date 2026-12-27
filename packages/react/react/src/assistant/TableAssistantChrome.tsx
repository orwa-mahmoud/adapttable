/**
 * The assistant panel: structure, keyboard, part names, announcements.
 *
 * Nothing a reader can click is drawn here — every control is a kit slot, so
 * a Mantine table's assistant is Mantine and an antd table's is antd. What
 * this file owns is the behaviour that must be identical everywhere: which
 * surface a viewport gets, where focus goes, what Escape does, and what a
 * screen reader is told.
 *
 * The panel is deliberately NOT inside the table. It sits beside it, so it
 * never covers the cells the reader is asking about; on a viewport too narrow
 * for both, it becomes the kit's own modal sheet instead of a panel squeezed
 * to nothing.
 */

import { type ApprovalReview, type TableLabels } from "@adapttable/core";
import {
  approvalReview,
  ASSISTANT_LABELS,
  ASSISTANT_LAUNCHER_MARK_STYLE,
  ASSISTANT_LAUNCHER_WAITING_STYLE,
  assistantBadgeTone,
  assistantComposerState,
  assistantLauncherName,
  assistantQuestion,
  assistantRejoinable,
  assistantWithGreeting,
  focusedElement,
  resolveFeatureLabels,
  type TableAssistantProps as NeutralTableAssistantProps,
} from "@adapttable/core/binding";
import {
  type CSSProperties,
  type ReactElement,
  type ReactNode,
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";

import { LiveRegion } from "../a11y/LiveRegion";
import type { AgentApprovalPending } from "../editing/AgentApprovalChrome";
import {
  ApprovalReviewChrome,
  type ApprovalReviewSlots,
} from "../editing/ApprovalReviewChrome";
import { useLatest } from "../hooks/useLatest";
import { useFieldEscape } from "../overlays/useFieldEscape";
import { AssistantComposer } from "./AssistantComposer";
import { CloseIcon, SettingsIcon, SuggestionIcon } from "./assistantIcons";
import {
  AssistantAlwaysAllowed,
  AssistantMessage,
  AssistantWorking,
  BUBBLE_CSS,
  SpeakerMark,
} from "./AssistantMessages";
import {
  FLOATING_MIN_WIDTH,
  floatingFits,
  floatingStyle,
  launcherStyle,
} from "./assistantPlacement";
import type {
  TableAssistantAvatars,
  TableAssistantSlots,
} from "./assistantSlots";
import {
  type TableAssistantMessageView,
  type TableAssistantView,
} from "./assistantView";

export type { TableAssistantBoundary } from "./assistantPlacement";

/** Whether the panel is mid-turn — re-exported for a host's own chrome. */
export { assistantIsBusy } from "./assistantView";
import { useConversationScroll } from "./useConversationScroll";
import { useKeptPanelFocus } from "./useKeptPanelFocus";

const ASSISTANT_GROUPS = [ASSISTANT_LABELS] as const;

export type { TableAssistantPresentation } from "@adapttable/core/binding";

/**
 * Props for an adapter `TableAssistant` — `@adapttable/core`'s
 * `TableAssistantProps` with React's node.
 *
 * @public
 */
export type TableAssistantProps = NeutralTableAssistantProps<ReactNode>;

/** Props for {@link TableAssistantChrome}. @public */
export interface TableAssistantChromeProps extends TableAssistantProps {
  /** The kit's components for each part. */
  readonly slots: TableAssistantSlots;
}

/**
 * Whether a floating window still fits.
 *
 * Subscribed rather than measured once: a reader who rotates a tablet or
 * drags a window narrower gets the sheet, and the conversation carries over
 * because only the surface changes — the controller above it never remounts.
 */
function useFloatingFits(): boolean {
  const subscribe = useCallback((notify: () => void) => {
    // `matchMedia` is absent in jsdom, and the minimal stubs test setups and
    // embedded webviews install often return nothing usable. Resize is the
    // coarser signal but it is always there, so the window still becomes a
    // sheet on a narrow viewport rather than throwing on the way.
    const query =
      typeof window.matchMedia === "function"
        ? window.matchMedia(`(min-width: ${String(FLOATING_MIN_WIDTH)}px)`)
        : undefined;
    if (typeof query?.addEventListener !== "function") {
      window.addEventListener("resize", notify);
      return () => {
        window.removeEventListener("resize", notify);
      };
    }
    query.addEventListener("change", notify);
    return () => {
      query.removeEventListener("change", notify);
    };
  }, []);
  return useSyncExternalStore(
    subscribe,
    () => floatingFits(window.innerWidth),
    () => true
  );
}

function Header({
  slots,
  labels,
  status,
  onClose,
  onSettings,
  avatars,
}: {
  readonly slots: TableAssistantSlots;
  readonly labels: TableLabels | undefined;
  readonly status: string;
  readonly onClose: () => void;
  readonly onSettings?: () => void;
  readonly avatars?: TableAssistantAvatars;
}): ReactElement {
  const face =
    avatars?.assistant === undefined ? {} : { avatar: avatars.assistant };
  const Badge = slots.Badge;
  const Button = slots.Button;
  const connection =
    labels?.assistantConnection?.(status) ?? status.replace("-", " ");
  return (
    <header
      data-adapttable-part="assistant-header"
      style={{
        display: "flex",
        alignItems: "center",
        gap: "0.5em",
        minHeight: "3.5em",
        paddingInline: "0.25em",
        flexShrink: 0,
      }}
    >
      {/* The same face it speaks with. A host that gave the assistant a
          picture gave it one assistant, and a header wearing something else
          is a second one. */}
      <SpeakerMark
        mine={false}
        hidden={false}
        part="assistant-mark"
        {...face}
      />
      <span
        data-adapttable-part="assistant-title"
        style={{
          fontWeight: 600,
          whiteSpace: "nowrap",
          overflow: "hidden",
          textOverflow: "ellipsis",
        }}
      >
        {resolveFeatureLabels(labels, ASSISTANT_GROUPS).assistantTitle}
      </span>
      <Badge
        label={connection}
        part="assistant-connection"
        tone={assistantBadgeTone(status)}
      />
      {/* The controls sit together at the trailing edge, as icons: the header
          is one row at 400px wide, and a spelled-out "Assistant settings"
          across it is what pushed the title onto a second line. */}
      <span
        style={{
          marginInlineStart: "auto",
          display: "flex",
          alignItems: "center",
          gap: "0.15em",
        }}
      >
        {onSettings ? (
          <Button
            label={
              resolveFeatureLabels(labels, ASSISTANT_GROUPS).assistantSettings
            }
            tooltip={
              resolveFeatureLabels(labels, ASSISTANT_GROUPS).assistantSettings
            }
            part="assistant-settings"
            variant="subtle"
            icon={<SettingsIcon />}
            iconOnly
            onClick={onSettings}
          />
        ) : null}
        <Button
          label={resolveFeatureLabels(labels, ASSISTANT_GROUPS).assistantClose}
          tooltip={
            resolveFeatureLabels(labels, ASSISTANT_GROUPS).assistantClose
          }
          part="assistant-close"
          variant="subtle"
          icon={<CloseIcon />}
          iconOnly
          onClick={onClose}
        />
      </span>
    </header>
  );
}

/**
 * The assistant's own button, wearing the approval chrome's shape.
 *
 * The review needs four controls and the panel already has a button slot
 * with a variant vocabulary, so no adapter grows four more slots to review a
 * write in the window it already draws.
 */
function approvalSlots(slots: TableAssistantSlots): ApprovalReviewSlots {
  const Button = slots.Button;
  return {
    Approve: (props) => <Button {...props} variant="primary" />,
    Reject: (props) => <Button {...props} variant="secondary" />,
    Action: (props) => <Button {...props} variant="subtle" />,
    // A real <ul>, not a div wearing role="list": the element carries the
    // semantics everywhere, including where ARIA support is patchy.
    List: ({ part, label, className, children }) => (
      <ul
        data-adapttable-part={part}
        className={className}
        aria-label={label}
        style={{ listStyle: "none", margin: 0, padding: 0 }}
      >
        {children}
      </ul>
    ),
  };
}

/** The control that opens the conversation, and says when one is parked. */
function Launcher({
  labels,
  waiting,
  slots,
  onOpen,
  avatars,
}: {
  readonly labels: TableLabels | undefined;
  readonly waiting: boolean;
  readonly slots: TableAssistantSlots;
  readonly onOpen: () => void;
  readonly avatars?: TableAssistantAvatars;
}): ReactElement {
  const face =
    avatars?.assistant === undefined ? {} : { avatar: avatars.assistant };
  const Button = slots.Button;
  return (
    // The face, and nothing else. A corner button carrying a glyph plus the
    // words "Ask AI" spends a whole line saying what the face already says,
    // and the face is the one thing a reader recognises from across a page.
    // Its name stays on the control for anyone who cannot see it.
    <Button
      label={assistantLauncherName(labels, waiting)}
      part="assistant-launcher"
      // Subtle, because the mark inside already carries its own ground. A
      // solid button would paint the kit's primary behind it and give the
      // reader a white robot here and a coloured one everywhere else.
      variant="subtle"
      iconOnly
      tooltip={resolveFeatureLabels(labels, ASSISTANT_GROUPS).assistantOpen}
      icon={
        <span
          data-adapttable-part="assistant-launcher-mark"
          style={ASSISTANT_LAUNCHER_MARK_STYLE}
        >
          <SpeakerMark mine={false} hidden={false} {...face} />
          {waiting ? (
            <span
              data-adapttable-part="assistant-launcher-waiting"
              aria-hidden="true"
              style={ASSISTANT_LAUNCHER_WAITING_STYLE}
            >
              •
            </span>
          ) : null}
        </span>
      }
      onClick={onOpen}
    />
  );
}

/**
 * Modal mode: the review in the kit's own dialog.
 *
 * Every kit already supplies one for the narrow-viewport sheet, so no
 * adapter grows a second modal to review a write. It is drawn whether or not
 * the conversation is open — the decision is what is waiting — and it is the
 * only place the controls appear in this mode.
 */
function ApprovalModal({
  approval,
  labels,
  slots,
}: {
  readonly approval: AgentApprovalPending | null;
  readonly labels: TableLabels | undefined;
  readonly slots: TableAssistantSlots;
}): ReactElement | null {
  const mine = approval?.presentation === "modal" ? approval : null;
  const review = approvalReview(mine, labels);
  if (!review || !mine) return null;
  const Sheet = slots.Sheet;
  return (
    <Sheet
      label={review.summary}
      part="assistant-approval-modal"
      open
      onClose={mine.reject}
    >
      <div data-adapttable-part="assistant-approval-modal-content">
        <AssistantApproval
          review={review}
          pending={mine}
          labels={labels}
          slots={slots}
          expanded
        />
      </div>
    </Sheet>
  );
}

/**
 * The review, wired to the panel's own controls.
 *
 * A component rather than a bundle of props assembled in the middle of the
 * conversation's markup: the panel then only decides WHERE the review goes,
 * not what it is given.
 */
function AssistantApproval({
  review,
  pending,
  labels,
  slots,
  expanded,
  onExpand,
  onBack,
}: {
  readonly review: ApprovalReview;
  readonly pending: AgentApprovalPending;
  readonly labels: TableLabels | undefined;
  readonly slots: TableAssistantSlots;
  readonly expanded?: boolean;
  readonly onExpand?: () => void;
  readonly onBack?: () => void;
}): ReactElement {
  return (
    <ApprovalReviewChrome
      review={review}
      {...(labels ? { labels } : {})}
      slots={approvalSlots(slots)}
      {...(expanded ? { expanded } : {})}
      {...(onExpand ? { onExpand } : {})}
      {...(onBack ? { onBack } : {})}
      onApprove={pending.approve}
      onReject={pending.reject}
      {...(pending.decideAt ? { onDecide: pending.decideAt } : {})}
      {...(pending.alwaysAllow ? { onAlwaysAllow: pending.alwaysAllow } : {})}
    />
  );
}

/**
 * The conversation so far, and the turn still running at the end of it.
 *
 * @internal
 */
function Transcript({
  assistant,
  messages,
  labels,
  slots,
  messageAction,
  receipts,
  parked,
  avatars,
}: {
  readonly assistant: TableAssistantView;
  /** Every message to draw, the opening line included. */
  readonly messages: readonly TableAssistantMessageView[];
  readonly labels: TableLabels | undefined;
  readonly slots: TableAssistantSlots;
  readonly messageAction: TableAssistantProps["messageAction"];
  readonly receipts?: boolean;
  readonly avatars?: TableAssistantAvatars;
  /** Whether a write is waiting on the reader's approval. */
  readonly parked?: boolean;
}): ReactElement {
  const marks = avatars ? { avatars } : {};
  return (
    <ul
      data-adapttable-part="assistant-messages"
      style={{
        listStyle: "none",
        margin: 0,
        // Half an em each side, which is what a tail needs to sit beside its
        // bubble rather than under the panel's edge.
        padding: "0 0.5em",
        display: "flex",
        flexDirection: "column",
        // Turns are further apart than the lines within one, so the eye finds
        // the boundary between them without a rule drawn across the panel.
        gap: "1.15em",
      }}
    >
      {messages.map((message, index) => (
        <AssistantMessage
          key={message.id}
          message={message}
          // The mark stops repeating down a run from the same speaker. One
          // conversation, not a column of name tags.
          leads={messages[index - 1]?.role !== message.role}
          labels={labels}
          slots={slots}
          {...marks}
          action={messageAction?.(message)}
          undo={
            assistant.undo?.messageId === message.id
              ? assistant.undo
              : undefined
          }
          onUndo={() => {
            void assistant.undoTurn?.();
          }}
          onUndoAction={(idempotencyKey) => {
            void assistant.undoAction?.(idempotencyKey);
          }}
          receipts={receipts}
          {...(message.question && assistant.answer
            ? { onAnswer: assistant.answer }
            : {})}
        />
      ))}
      {/* At the end of the transcript, where the reply will land — but not
          while a question is parked on the reader. Nothing is working then:
          the turn is waiting on them, and saying otherwise is why a question
          gets read as progress. */}
      {assistant.busy && !assistantQuestion(messages) && !parked ? (
        <AssistantWorking labels={labels} progress={assistant.progress} />
      ) : null}
    </ul>
  );
}

/**
 * Every change in a write, on a screen of its own.
 *
 * The conversation is hidden rather than scrolled past while this is up: a
 * reader deciding on forty rows is doing one thing, and the transcript under
 * it is forty rows of distance from the controls.
 */
function FullApproval({
  review,
  pending,
  labels,
  slots,
  onBack,
}: {
  readonly review: ApprovalReview;
  readonly pending: AgentApprovalPending;
  readonly labels: TableLabels | undefined;
  readonly slots: TableAssistantSlots;
  readonly onBack: () => void;
}): ReactElement {
  return (
    <div
      data-adapttable-part="assistant-approval-full"
      style={{ height: "100%", overflowY: "auto" }}
    >
      <AssistantApproval
        review={review}
        pending={pending}
        labels={labels}
        slots={slots}
        expanded
        onBack={onBack}
      />
    </div>
  );
}

/**
 * What the panel says under the transcript, when it has something to say.
 *
 * Three different sentences that never appear together: a turn that failed, a
 * connection that went while the work carried on, and a conversation with no
 * connection at all. One component so a reader is never told two of them, and
 * so each keeps its own part name.
 */
function PanelNotice({
  assistant,
  labels,
  slots,
  rejoin,
}: {
  readonly assistant: TableAssistantView;
  readonly labels: TableLabels | undefined;
  readonly slots: TableAssistantSlots;
  /** Whether there is work to rejoin and nothing running. */
  readonly rejoin: boolean;
}): ReactElement | null {
  const Button = slots.Button;
  if (assistant.error !== undefined) {
    // The runtime's own message names continuations and backends; a reader
    // gets the sentence for what it means to them, and only falls back to
    // that message when nobody wrote one.
    const said =
      assistant.errorCode === undefined
        ? undefined
        : resolveFeatureLabels(labels, ASSISTANT_GROUPS).assistantUnresolved(
            assistant.errorCode
          );
    return (
      <p
        data-adapttable-part="assistant-error"
        role="alert"
        // An address in a backend's own words has nowhere to break.
        style={{ overflowWrap: "anywhere" }}
      >
        {said ?? assistant.error}
      </p>
    );
  }
  if (rejoin) {
    return (
      <p data-adapttable-part="assistant-detached">
        {resolveFeatureLabels(labels, ASSISTANT_GROUPS).assistantDetached}{" "}
        <Button
          label={resolveFeatureLabels(labels, ASSISTANT_GROUPS).assistantRejoin}
          part="assistant-rejoin"
          variant="secondary"
          onClick={() => void assistant.resume?.()}
        />
      </p>
    );
  }
  if (assistant.status === "disconnected") {
    return (
      <p data-adapttable-part="assistant-unavailable">
        {resolveFeatureLabels(labels, ASSISTANT_GROUPS).assistantUnavailable}
      </p>
    );
  }
  return null;
}

/**
 * Only what the host actually gave.
 *
 * An optional prop has to be absent rather than `undefined` to fall back to
 * a default, and a component that decides that per prop grows a conditional
 * per prop. `greeting` is kept when it is an empty string: silence is a value
 * a host chose, not a prop it left out.
 */
function present<T extends object>(given: T): Partial<T> {
  return Object.fromEntries(
    Object.entries(given).filter(([, value]) => value !== undefined)
  ) as Partial<T>;
}

function Body({
  assistant,
  labels,
  slots,
  note,
  greeting,
  avatars,
  messageAction,
  approval,
  receipts,
}: {
  readonly assistant: TableAssistantView;
  readonly labels: TableLabels | undefined;
  readonly slots: TableAssistantSlots;
  readonly note?: string;
  readonly greeting?: string;
  readonly avatars?: TableAssistantAvatars;
  readonly messageAction: TableAssistantProps["messageAction"];
  readonly approval?: AgentApprovalPending | null;
  readonly receipts?: boolean;
}): ReactElement {
  const {
    ref: conversationRef,
    onScroll,
    hasUnseen,
    jumpToLatest,
  } = useConversationScroll(assistant.messages.length);
  const [expanded, setExpanded] = useState(false);
  // Omitted leaves the built-in greeting; an empty string is a host asking
  // for silence, which is a value and has to travel as one.
  // Optional, so it travels as a spread rather than an undefined prop.
  const marks = avatars ? { avatars } : {};
  // Only writes this surface owns. A write reviewed above the table or in a
  // modal is named here, never given a second set of controls.
  const mine = approval?.presentation === "widget" ? approval : null;
  const review = approvalReview(mine, labels);
  if (!review && expanded) setExpanded(false);
  const Button = slots.Button;
  // A write waiting on the reader parks the transcript's own indicators; the
  // approval is what is happening, and two things claiming to be are one too
  // many.
  const parked = Boolean(approval);
  // The opening line, ahead of whatever has been said since. An empty string
  // is a host asking for silence; omitted leaves the built-in question.
  const shown = assistantWithGreeting(assistant.messages, greeting, labels);
  const showingFullList = Boolean(review && expanded);
  return (
    <div
      data-adapttable-part="assistant-conversation-region"
      style={{
        position: "relative",
        flex: 1,
        minHeight: 0,
        display: "flex",
        flexDirection: "column",
      }}
    >
      {review && expanded && mine ? (
        <FullApproval
          review={review}
          pending={mine}
          labels={labels}
          slots={slots}
          onBack={() => setExpanded(false)}
        />
      ) : null}
      <div
        ref={conversationRef}
        onScroll={onScroll}
        data-adapttable-part="assistant-conversation"
        hidden={showingFullList}
        // Never sideways. A bubble's tail sits outside the bubble, and a
        // panel that scrolls to reveal half an em of it is a panel the reader
        // has to drag straight before they can read the conversation.
        // Positioned, so the hidden speaker names scroll with their messages
        // and give nothing around the conversation a scroll of its own.
        style={{
          position: "relative",
          height: "100%",
          overflowY: "auto",
          overflowX: "hidden",
        }}
      >
        {/* One list, one renderer. The opening line is the assistant's first
            message, not a screen shown instead of the conversation — held
            apart it was replaced the moment the reader said anything. */}
        <Transcript
          assistant={assistant}
          messages={shown}
          labels={labels}
          slots={slots}
          messageAction={messageAction}
          receipts={receipts}
          {...marks}
          parked={parked}
        />
        {note && assistant.messages.length === 0 ? (
          <p
            data-adapttable-part="assistant-empty-note"
            style={{
              margin: "0.5em 0 0 2.6em",
              opacity: 0.7,
              fontSize: "0.9em",
              maxInlineSize: "26em",
            }}
          >
            {note}
          </p>
        ) : null}
        {/* A standing decision, not something this turn did — so it sits with
            the examples rather than in the transcript. */}
        {assistant.revokeAlwaysAllow ? (
          <AssistantAlwaysAllowed
            allowed={assistant.alwaysAllowed ?? []}
            labels={labels}
            slots={slots}
            onRevoke={assistant.revokeAlwaysAllow}
          />
        ) : null}
      </div>
      {review && !expanded && mine ? (
        <div
          data-adapttable-part="assistant-approval"
          // Whole beside the conversation; where the window is lower than
          // that, it scrolls, so its buttons stay clear of the composer.
          style={{
            flex: "0 0 auto",
            boxSizing: "border-box",
            maxHeight: "100%",
            overflowY: "auto",
            borderBlockStart: "1px solid",
            borderColor: "inherit",
            padding: "0.5em 0",
          }}
        >
          <AssistantApproval
            review={review}
            pending={mine}
            labels={labels}
            slots={slots}
            onExpand={() => setExpanded(true)}
          />
        </div>
      ) : null}
      {approval && !mine ? (
        // Reviewed somewhere else. Say so; do not offer the decision twice.
        <p
          data-adapttable-part="assistant-approval-elsewhere"
          style={{ margin: 0 }}
        >
          {
            resolveFeatureLabels(labels, ASSISTANT_GROUPS)
              .approvalWaitingElsewhere
          }
        </p>
      ) : null}
      {hasUnseen ? (
        <span
          style={{
            position: "absolute",
            insetBlockEnd: "0.5em",
            insetInline: 0,
            width: "fit-content",
            marginInline: "auto",
          }}
        >
          <Button
            label={
              resolveFeatureLabels(labels, ASSISTANT_GROUPS)
                .assistantNewMessages
            }
            part="assistant-jump-latest"
            variant="secondary"
            onClick={jumpToLatest}
          />
        </span>
      ) : null}
    </div>
  );
}

/** What the assistant is drawn in, once the presentation has been resolved. */
function openSurface({
  open,
  resolved,
  title,
  className,
  boundary,
  close,
  dir,
  contents,
  slots,
}: {
  readonly open: boolean;
  readonly resolved: string;
  readonly title: string;
  readonly className?: string;
  readonly boundary: NonNullable<TableAssistantProps["boundary"]>;
  readonly close: () => void;
  readonly dir?: "ltr" | "rtl";
  readonly contents: ReactNode;
  readonly slots: TableAssistantSlots;
}): ReactNode {
  if (!open) return null;
  if (resolved === "floating") {
    return (
      <slots.Window
        label={title}
        part="assistant-window"
        className={className}
        style={floatingStyle(boundary)}
      >
        {contents}
      </slots.Window>
    );
  }
  if (resolved === "sheet") {
    return (
      // The one surface every kit draws through a portal, which lands at the
      // document root and never sees the direction of the subtree it came
      // from. That is why this is the slot that takes a `dir`.
      <slots.Sheet
        label={title}
        part="assistant-sheet"
        className={className}
        open
        onClose={close}
        {...(dir ? { dir } : {})}
      >
        {contents}
      </slots.Sheet>
    );
  }
  return (
    <slots.Panel label={title} part="assistant-panel" className={className}>
      {contents}
    </slots.Panel>
  );
}

/**
 * Close the panel. Dictation stops with it, however it was closed, and with
 * the table.
 */
function useClosing(
  open: boolean,
  onOpenChange: TableAssistantChromeProps["onOpenChange"],
  speech: TableAssistantChromeProps["speech"]
): () => void {
  const speechRef = useLatest(speech);
  const voiceWasOpen = useRef(open);
  const close = useCallback(() => {
    speechRef.current?.stop();
    voiceWasOpen.current = false;
    onOpenChange(false);
  }, [onOpenChange, speechRef]);
  useEffect(() => {
    if (voiceWasOpen.current && !open) speechRef.current?.stop();
    voiceWasOpen.current = open;
  }, [open, speechRef]);
  useEffect(
    () => () => {
      speechRef.current?.stop();
    },
    [speechRef]
  );
  return close;
}

/**
 * The assistant panel.
 *
 * @param props - See {@link TableAssistantChromeProps}.
 * @returns The launcher, the panel, or both.
 *
 * @public
 */
export function TableAssistantChrome({
  assistant,
  open,
  onOpenChange,
  presentation = "panel",
  labels,
  className,
  launcher = true,
  onSettings,
  boundary = "viewport",
  note,
  greeting,
  avatars,
  messageAction,
  approval = assistant.approval,
  slots,
  speech,
  dir,
  receipts = true,
  accent,
}: Readonly<TableAssistantChromeProps>): ReactElement {
  const wide = useFloatingFits();
  const launcherRef = useRef<HTMLElement | null>(null);
  const surfaceRef = useRef<HTMLDivElement | null>(null);
  const [mountedSurface, setMountedSurface] = useState<HTMLDivElement | null>(
    null
  );
  const focusedComposer = useRef<HTMLElement | null>(null);
  const captureSurface = useCallback((element: HTMLDivElement | null) => {
    surfaceRef.current = element;
    setMountedSurface(element);
  }, []);
  const keptFocus = useKeptPanelFocus(surfaceRef);
  // Both optional, so both travel as spreads rather than undefined props.
  const given = present({ greeting, avatars });
  // The header and the transcript wear the same face, so the question of
  // whether the host gave one is asked once.
  const marks = present({ avatars });
  // The launcher lives outside the panel, so the accent cannot be set on the
  // panel alone: a closed assistant would wear the page's text colour and an
  // open one the kit's, which is the same mark in two colours.
  const accentStyle: CSSProperties = accent
    ? ({ "--adapttable-assistant-accent": accent } as CSSProperties)
    : {};
  const Button = slots.Button;

  const close = useClosing(open, onOpenChange, speech);

  // Opening puts the reader where they were going. The launcher leaves the
  // document when the panel takes its place, so without this a keyboard
  // reader who pressed it is left on `body` and has to tab the whole page to
  // reach the thing they just opened. The composer is what they came for.
  useEffect(() => {
    if (!open) {
      focusedComposer.current = null;
      return;
    }
    const composer = mountedSurface?.querySelector<HTMLElement>(
      '[data-adapttable-part="assistant-input"]'
    );
    // Opening can precede session attachment. A disabled input cannot receive
    // focus; finish the initial handoff once the controller becomes usable.
    if (
      !composer ||
      composer.matches(":disabled") ||
      focusedComposer.current === composer
    )
      return;
    composer?.focus();
    if (focusedElement() === composer) focusedComposer.current = composer;
    const frame = requestAnimationFrame(() => {
      const active = focusedElement(composer.ownerDocument);
      // A native focus trap may activate on the enclosing dialog. Finish
      // that handoff, but respect a reader who already focused another control.
      if (
        !composer.isConnected ||
        (active && active !== composer && !active.contains(composer))
      )
        return;
      composer.focus();
      if (focusedElement(composer.ownerDocument) === composer)
        focusedComposer.current = composer;
    });
    return () => cancelAnimationFrame(frame);
  }, [open, mountedSurface, assistant.status]);

  // Closing returns the reader where they were. Without this, focus falls to
  // the document and the next Tab starts from the top of the page. Only a
  // panel that was open closes: a first render that starts closed leaves
  // focus, and the page's scroll position, where the page put them.
  const launcherWasOpen = useRef(open);
  useEffect(() => {
    const closed = launcherWasOpen.current && !open;
    launcherWasOpen.current = open;
    if (!closed) return;
    const trigger = launcherRef.current?.querySelector<HTMLElement>(
      '[data-adapttable-part="assistant-launcher"]'
    );
    trigger?.focus();
    const frame = requestAnimationFrame(() => trigger?.focus());
    return () => cancelAnimationFrame(frame);
  }, [open]);

  // An input method's Escape ends a word, not the conversation: neither the
  // pane nor the kit's sheet around it hears the key.
  useFieldEscape(open, surfaceRef, undefined);

  useEffect(() => {
    if (!open || !mountedSurface) return;
    let active = true;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      // Native listeners run before React's delegated handlers. Let the
      // innermost kit menu consume Escape before deciding to close the pane.
      queueMicrotask(() => {
        if (!active || event.defaultPrevented) return;
        event.preventDefault();
        close();
      });
    };
    mountedSurface.addEventListener("keydown", onKey);
    return () => {
      active = false;
      mountedSurface.removeEventListener("keydown", onKey);
    };
  }, [open, mountedSurface, close]);

  // A floating request that cannot fit becomes the kit's own modal sheet.
  // The switch is deliberate and only ever applies to `floating`: an explicit
  // `panel` stays a panel, because silently modalizing what a host asked to
  // place itself is worse than a narrow one.
  const resolved =
    presentation === "floating" && !wide ? "sheet" : presentation;
  const title = resolveFeatureLabels(labels, ASSISTANT_GROUPS).assistantTitle;
  // Everything eligible, primary and overflow alike: a menu has room for the
  // lot, which is the whole reason it replaced a list that had to be split.
  const examples = {
    label: resolveFeatureLabels(labels, ASSISTANT_GROUPS).assistantExamples,
    items: assistant.suggestions.map((suggestion) => ({
      id: suggestion.id,
      title: suggestion.title,
      ...(suggestion.description
        ? { description: suggestion.description }
        : {}),
      icon: <SuggestionIcon kind={suggestion.kind} />,
      part: "assistant-examples-item",
    })),
    onSelect: (id: string): void => {
      void assistant.runSuggestion(id);
    },
  };

  // The one box the panel has. A question the assistant asked is answered
  // here rather than in a second box drawn beside it: two text inputs on one
  // screen is a form, and a reader has to work out which one is theirs.
  const composer = assistantComposerState(assistant);
  // Offered whenever there is work to rejoin and no turn in flight — which
  // covers a connection released a moment ago and a handle a host kept across
  // a reload. A stopped turn leaves nothing here, so the control's absence is
  // itself the difference between the two.
  const rejoin = assistantRejoinable(assistant);

  const contents = (
    <div
      ref={captureSurface}
      {...keptFocus}
      data-adapttable-part="assistant-surface"
      style={{
        display: "flex",
        flexDirection: "column",
        gap: "0.5em",
        height: "100%",
        minHeight: 0,
        // Set on every surface the assistant owns, so each is drawn in the
        // kit's colour without any of its parts naming one.
        ...accentStyle,
      }}
    >
      {/* The bubble tails, which need a pseudo-element and so cannot be
          inline with the rest of the bubble. */}
      <style>{BUBBLE_CSS}</style>
      <Header
        slots={slots}
        labels={labels}
        status={assistant.status}
        onClose={close}
        onSettings={onSettings}
        {...marks}
      />
      {/* Status only — re-reading the transcript on every token is what makes
          a chat unusable with a screen reader. */}
      <LiveRegion part="assistant-status" statusRole>
        {labels?.assistantConnection?.(assistant.status) ?? assistant.status}
      </LiveRegion>
      <Body
        assistant={assistant}
        labels={labels}
        slots={slots}
        note={note}
        {...given}
        messageAction={messageAction}
        approval={approval}
        receipts={receipts}
      />
      <PanelNotice
        assistant={assistant}
        labels={labels}
        slots={slots}
        rejoin={rejoin}
      />
      <AssistantComposer
        slots={slots}
        labels={labels}
        status={assistant.status}
        busy={composer.busy}
        draft={assistant.draft}
        setDraft={assistant.setDraft}
        onSend={composer.send}
        onStop={assistant.stop}
        sticky={resolved !== "panel"}
        answering={composer.answering}
        {...(speech ? { speech } : {})}
        {...(examples.items.length > 0 ? { examples } : {})}
      />
      {resolved === "sheet" ? (
        <Button
          label={
            resolveFeatureLabels(labels, ASSISTANT_GROUPS).assistantBackToTable
          }
          part="assistant-back"
          variant="subtle"
          onClick={close}
        />
      ) : null}
    </div>
  );

  const surface = openSurface({
    open,
    resolved,
    title,
    className,
    boundary,
    close,
    dir,
    contents,
    slots,
  });

  // Something is parked on this reader, wherever it is being reviewed.
  const waiting = approval !== null && approval !== undefined;

  return (
    <>
      <ApprovalModal
        approval={approval ?? null}
        labels={labels}
        slots={slots}
      />
      <span
        ref={launcherRef}
        data-adapttable-part="assistant-launcher-anchor"
        style={
          resolved === "floating" || resolved === "sheet"
            ? { ...launcherStyle(boundary), ...accentStyle }
            : { display: "contents", ...accentStyle }
        }
      >
        {launcher && !open ? (
          // A write parked behind a closed panel is invisible otherwise: the
          // reader closed the conversation and the turn is still waiting on
          // them. The launcher says so rather than letting it sit.
          <Launcher
            labels={labels}
            waiting={waiting}
            slots={slots}
            onOpen={() => {
              onOpenChange(true);
            }}
            {...marks}
          />
        ) : null}
      </span>
      {surface}
    </>
  );
}
