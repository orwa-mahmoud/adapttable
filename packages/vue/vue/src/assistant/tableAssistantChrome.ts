/** Conversation structure, focus, placement and announcements with required kit controls. */
import {
  ASSISTANT_CLOSE_ICON,
  ASSISTANT_LABELS,
  ASSISTANT_LAUNCHER_MARK_STYLE,
  ASSISTANT_LAUNCHER_WAITING_STYLE,
  ASSISTANT_SETTINGS_ICON,
  assistantBadgeTone,
  assistantFloatingFits,
  assistantFloatingStyle,
  assistantIsBusy,
  assistantLauncherName,
  assistantLauncherStyle,
  assistantQuestion,
  assistantRejoinable,
  assistantWithGreeting,
  assistantWorkingText,
  isComposingKey,
  resolveFeatureLabels,
} from "@adapttable/core/binding";
import {
  computed,
  defineComponent,
  h,
  nextTick,
  onBeforeUnmount,
  onMounted,
  onScopeDispose,
  type PropType,
  type ShallowRef,
  shallowRef,
  Teleport,
  type VNodeChild,
  watch,
} from "vue";

import { holdFocusInPanel } from "../holdFocus";
import { coreIcon } from "../layout/coreIcon";
import { useFullscreenContainer } from "../layout/popupLayer";
import { scheduleTick } from "../scheduleTick";
import { useScopeActivity } from "../store";
import { approvalIdentity } from "./approvalIdentity";
import { ApprovalReviewChrome } from "./approvalReviewChrome";
import { AssistantComposer, assistantTakesTurn } from "./assistantComposer";
import { AssistantMessage, speakerMark } from "./assistantMessages";
import type {
  ApprovalReviewSlots,
  TableAssistantButtonProps,
  TableAssistantProps,
  TableAssistantSlots,
} from "./contracts";
import {
  admitQuestionAnswer,
  captureQuestionOwner,
  type QuestionAdmission,
} from "./questionAdmission";

const ASSISTANT_GROUPS = [ASSISTANT_LABELS] as const;

/** @public */
export interface TableAssistantChromeProps extends TableAssistantProps {
  readonly slots: TableAssistantSlots;
}
type Mode = "panel" | "sheet" | "floating";
interface ChromeState {
  readonly active: Readonly<ShallowRef<boolean>>;
  readonly generation: Readonly<ShallowRef<number>>;
  readonly fits: Readonly<ShallowRef<boolean>>;
  readonly surface: ShallowRef<HTMLElement | null>;
  readonly anchor: ShallowRef<HTMLElement | null>;
  readonly conversation: ShallowRef<HTMLElement | null>;
  readonly unseen: Readonly<ShallowRef<boolean>>;
  readonly reviewExpanded: ShallowRef<boolean>;
  /** The table while it is in fullscreen, where nothing else is drawn. */
  readonly container: () => HTMLElement | undefined;
  /** Runs an example and hands focus to the composer. */
  readonly runExample: Readonly<ShallowRef<(id: string) => void>>;
  readonly close: () => void;
  readonly jump: () => void;
  readonly onScroll: () => void;
}
const liveStyle = {
  position: "absolute",
  width: "1px",
  height: "1px",
  overflow: "hidden",
  clipPath: "inset(50%)",
  whiteSpace: "nowrap",
} as const;
function button(
  props: TableAssistantChromeProps,
  label: string,
  part: string,
  onClick: () => void
) {
  return props.slots.Button({ label, part, onClick });
}
function reviewSlots(slots: TableAssistantSlots): ApprovalReviewSlots {
  const draw = (props: TableAssistantButtonProps) => slots.Button(props);
  return {
    Approve: (props) => draw({ ...props, variant: "primary" }),
    Reject: (props) => draw({ ...props, variant: "secondary" }),
    Action: (props) => draw({ ...props, variant: "subtle" }),
    List: (props) =>
      h(
        "ul",
        {
          "data-adapttable-part": props.part,
          "aria-label": props.label,
          class: props.className,
        },
        [props.children]
      ),
  };
}
/**
 * The write waiting on the reader: the one the panel is given, else the one
 * its conversation knows of, for a panel beside the table.
 */
function pendingApproval(props: TableAssistantChromeProps) {
  return props.approval ?? props.assistant.approval;
}
function review(
  props: TableAssistantChromeProps,
  expanded?: boolean,
  onExpand?: () => void,
  onBack?: () => void
) {
  const pending = pendingApproval(props);
  return pending
    ? h(ApprovalReviewChrome, {
        pending,
        labels: props.labels,
        slots: reviewSlots(props.slots),
        expanded,
        onExpand,
        onBack,
      })
    : null;
}
const ApprovalModalContent = /*#__PURE__*/ defineComponent(
  (props: { children: VNodeChild; onClose: () => void }) => {
    const root = shallowRef<HTMLElement | null>(null);
    let previous: HTMLElement | null = null;
    onMounted(() => {
      previous =
        document.activeElement instanceof HTMLElement
          ? document.activeElement
          : null;
      scheduleTick(() => {
        const target = root.value?.querySelector<HTMLElement>(
          'button:not(:disabled), [tabindex="0"]'
        );
        (target ?? root.value)?.focus();
      });
    });
    onBeforeUnmount(() => {
      if (root.value?.contains(document.activeElement) && previous?.isConnected)
        previous.focus();
    });
    return () =>
      h(
        "div",
        {
          ref: root,
          tabindex: -1,
          "data-adapttable-part": "assistant-approval-modal-content",
          // A sheet need not scroll by itself.
          style: { maxHeight: "100%", overflowY: "auto" },
          onKeydown: (event: KeyboardEvent) => {
            if (
              event.key !== "Escape" ||
              event.defaultPrevented ||
              isComposingKey(event)
            )
              return;
            event.preventDefault();
            event.stopPropagation();
            props.onClose();
          },
        },
        [props.children]
      );
  },
  {
    name: "ApprovalModalContent",
    props: {
      children: {
        type: [String, Number, Boolean, Array, Object] as PropType<VNodeChild>,
      },
      onClose: { type: Function as PropType<() => void>, required: true },
    },
  }
);
function modal(
  props: TableAssistantChromeProps,
  state: ChromeState
): VNodeChild {
  const pending = pendingApproval(props);
  if (pending?.presentation !== "modal") return null;
  const copy = resolveFeatureLabels(props.labels, ASSISTANT_GROUPS);
  const owner = state.generation.value;
  const close = () => {
    void Promise.resolve().then(() =>
      nextTick(() => {
        if (
          state.active.value &&
          state.generation.value === owner &&
          pendingApproval(props) === pending
        )
          pending.reject();
      })
    );
  };
  return props.slots.Sheet({
    label: copy.proposalSummary({
      changes: pending.operation ? 1 : pending.proposals.length,
      rows: new Set(pending.proposals.map((proposal) => proposal.rowKey)).size,
    }),
    part: "assistant-approval-modal",
    open: true,
    dir: props.dir,
    onClose: close,
    children: h(ApprovalModalContent, {
      children: review(props, true),
      onClose: close,
    }),
  });
}
function launcher(
  props: TableAssistantChromeProps,
  state: ChromeState,
  mode: Mode,
  contained: boolean
) {
  const copy = resolveFeatureLabels(props.labels, ASSISTANT_GROUPS);
  const pending = pendingApproval(props);
  const control =
    !props.open && props.launcher !== false
      ? props.slots.Button({
          label: assistantLauncherName(copy, Boolean(pending)),
          part: "assistant-launcher",
          onClick: () => props.onOpenChange(true),
          iconOnly: true,
          tooltip: copy.assistantOpen,
          icon: h("span", { style: ASSISTANT_LAUNCHER_MARK_STYLE }, [
            speakerMark(
              props.avatars?.assistant,
              "assistant",
              "assistant-launcher-mark"
            ),
            pending
              ? h(
                  "span",
                  {
                    "aria-hidden": "true",
                    "data-adapttable-part": "assistant-launcher-waiting",
                    style: ASSISTANT_LAUNCHER_WAITING_STYLE,
                  },
                  "•"
                )
              : null,
          ]),
        })
      : null;
  return h(
    "span",
    {
      ref: state.anchor,
      "data-adapttable-part": "assistant-launcher-anchor",
      dir: props.dir,
      style: mode === "panel" ? undefined : assistantLauncherStyle(contained),
    },
    [control]
  );
}
function header(props: TableAssistantChromeProps, state: ChromeState) {
  const copy = resolveFeatureLabels(props.labels, ASSISTANT_GROUPS);
  return h(
    "header",
    {
      "data-adapttable-part": "assistant-header",
      style: {
        display: "flex",
        alignItems: "center",
        gap: "0.5em",
        flexShrink: 0,
        minHeight: "3.5em",
      },
    },
    [
      speakerMark(props.avatars?.assistant, "assistant", "assistant-mark"),
      h(
        "span",
        {
          "data-adapttable-part": "assistant-title",
          style: { minWidth: 0, fontWeight: 600, overflowWrap: "anywhere" },
        },
        copy.assistantTitle
      ),
      props.slots.Badge({
        label: copy.assistantConnection(props.assistant.status),
        part: "assistant-connection",
        tone: assistantBadgeTone(props.assistant.status),
      }),
      h(
        "span",
        {
          style: {
            marginInlineStart: "auto",
            display: "flex",
            alignItems: "center",
            gap: "0.15em",
          },
        },
        [
          props.onSettings
            ? props.slots.Button({
                label: copy.assistantSettings,
                tooltip: copy.assistantSettings,
                part: "assistant-settings",
                icon: coreIcon(ASSISTANT_SETTINGS_ICON),
                iconOnly: true,
                variant: "subtle",
                onClick: props.onSettings,
              })
            : null,
          props.slots.Button({
            label: copy.assistantClose,
            tooltip: copy.assistantClose,
            part: "assistant-close",
            icon: coreIcon(ASSISTANT_CLOSE_ICON),
            iconOnly: true,
            variant: "subtle",
            onClick: state.close,
          }),
        ]
      ),
    ]
  );
}
function questionAdmission(
  props: TableAssistantChromeProps,
  state: ChromeState
): QuestionAdmission {
  return {
    current: () => props.assistant,
    active: () => state.active.value,
    generation: () => state.generation.value,
  };
}
function answerDraft(
  props: TableAssistantChromeProps,
  state: ChromeState
): (() => void) | undefined {
  const owner = captureQuestionOwner(
    props.assistant,
    assistantQuestion(props.assistant.messages),
    state.generation.value
  );
  if (!owner) return undefined;
  const admission = questionAdmission(props, state);
  return () => {
    const draft = props.assistant.draft;
    if (!draft.trim()) return;
    void admitQuestionAnswer(admission, owner, { text: draft.trim() }, draft);
  };
}
/** The dots rise in turn; where motion is unwelcome they hold still. */
const WORKING_CSS = `
@keyframes adapttable-assistant-dot {
  0%, 80%, 100% { opacity: 0.25; transform: translateY(0); }
  40% { opacity: 1; transform: translateY(-0.15em); }
}
@media (prefers-reduced-motion: reduce) {
  [data-adapttable-part="assistant-working-dot"] { animation: none !important; opacity: 0.55; }
}
`;

/**
 * A running turn, in the place of its answer and beside the face that will
 * give it. The status line announces it, so a screen reader is not told twice.
 */
function workingLine(face: VNodeChild, word: string): VNodeChild {
  return h(
    "li",
    {
      "data-adapttable-part": "assistant-working",
      "aria-hidden": "true",
      style: {
        display: "flex",
        alignItems: "center",
        gap: "0.5em",
        opacity: 0.75,
        minHeight: "1.5em",
      },
    },
    [
      h("style", WORKING_CSS),
      speakerMark(face, "assistant"),
      h(
        "span",
        { style: { display: "inline-flex", gap: "0.25em" } },
        [0, 1, 2].map((index) =>
          h("span", {
            "data-adapttable-part": "assistant-working-dot",
            style: {
              width: "0.35em",
              height: "0.35em",
              borderRadius: "50%",
              background: "currentColor",
              animation: `adapttable-assistant-dot 1.2s ${String(index * 0.16)}s infinite ease-in-out`,
            },
          })
        )
      ),
      h("span", { "data-adapttable-part": "assistant-working-text" }, word),
    ]
  );
}

function messages(props: TableAssistantChromeProps, state: ChromeState) {
  const copy = resolveFeatureLabels(props.labels, ASSISTANT_GROUPS);
  const assistant = props.assistant;
  const rows = assistantWithGreeting(
    assistant.messages,
    props.greeting,
    copy
  ).map((message) => {
    const owner = captureQuestionOwner(
      assistant,
      message.question,
      state.generation.value
    );
    const admission = questionAdmission(props, state);
    return h(AssistantMessage, {
      key: message.id,
      message,
      labels: copy,
      slots: props.slots,
      avatars: props.avatars,
      receipts: props.receipts,
      undo: assistant.undo,
      onUndo: assistant.undoTurn
        ? () => {
            void assistant.undoTurn?.();
          }
        : undefined,
      onUndoAction: assistant.undoAction
        ? (key) => {
            void assistant.undoAction?.(key);
          }
        : undefined,
      action: props.messageAction?.(message),
      onAnswer: owner
        ? (answer) => {
            void admitQuestionAnswer(admission, owner, answer);
          }
        : undefined,
    });
  });
  const working =
    (assistant.busy ?? assistantIsBusy(assistant.status)) &&
    !assistantQuestion(assistant.messages) &&
    !pendingApproval(props);
  return h(
    "ul",
    {
      "data-adapttable-part": "assistant-messages",
      style: {
        listStyle: "none",
        margin: 0,
        padding: 0,
        display: "grid",
        gap: "1em",
      },
    },
    [
      ...rows,
      working
        ? workingLine(
            props.avatars?.assistant,
            assistantWorkingText(assistant.progress, copy)
          )
        : null,
    ]
  );
}
/**
 * Buttons that leave or turn off as they are pressed, and the ones of their
 * kind the reader goes on to. An approval's are not among them: the next one
 * is read before it is answered.
 */
const LEAVING: Readonly<Record<string, readonly string[]>> = {
  "assistant-receipt-undo-button": [
    "assistant-receipt-undo-button",
    "assistant-receipts-undo-all-button",
  ],
  "assistant-receipts-undo-all-button": ["assistant-receipts-undo-all-button"],
  "assistant-undo-button": ["assistant-undo-button"],
  "assistant-always-allowed-revoke": ["assistant-always-allowed-revoke"],
};
function allowances(props: TableAssistantChromeProps) {
  const assistant = props.assistant;
  if (!assistant.alwaysAllowed?.length || !assistant.revokeAlwaysAllow)
    return null;
  const copy = resolveFeatureLabels(props.labels, ASSISTANT_GROUPS);
  return h("div", { "data-adapttable-part": "assistant-always-allowed" }, [
    h(
      "span",
      { "data-adapttable-part": "assistant-always-allowed-title" },
      copy.assistantAlwaysAllowedTitle
    ),
    h(
      "ul",
      assistant.alwaysAllowed.map(({ capability, name }) =>
        h(
          "li",
          {
            key: capability,
            "data-adapttable-part": "assistant-always-allowed-item",
          },
          [
            props.slots.Button({
              label: copy.assistantAlwaysAllowedRevoke(capability),
              children:
                copy.assistantCapabilityName(capability) ?? name ?? capability,
              part: "assistant-always-allowed-revoke",
              onClick: () => props.assistant.revokeAlwaysAllow?.(capability),
            }),
          ]
        )
      )
    ),
  ]);
}
function status(props: TableAssistantChromeProps) {
  const assistant = props.assistant;
  const copy = resolveFeatureLabels(props.labels, ASSISTANT_GROUPS);
  if (assistant.error !== undefined) {
    const localized =
      assistant.errorCode === undefined
        ? undefined
        : copy.assistantUnresolved(assistant.errorCode);
    return h(
      "p",
      { "data-adapttable-part": "assistant-error", role: "alert" },
      localized ?? assistant.error
    );
  }
  if (assistantRejoinable(assistant))
    return h("p", { "data-adapttable-part": "assistant-detached" }, [
      copy.assistantDetached,
      button(props, copy.assistantRejoin, "assistant-rejoin", () => {
        void assistant.resume?.();
      }),
    ]);
  return assistant.status === "disconnected"
    ? h(
        "p",
        { "data-adapttable-part": "assistant-unavailable" },
        copy.assistantUnavailable
      )
    : null;
}
function approval(props: TableAssistantChromeProps, state: ChromeState) {
  const pending = pendingApproval(props);
  if (!pending) return null;
  if (pending.presentation === "widget")
    return h(
      "div",
      {
        "data-adapttable-part": "assistant-approval",
        // Whole beside the conversation; where the window is lower than that,
        // it scrolls, so its buttons stay off the composer and in reach.
        style: { flex: "0 0 auto", maxHeight: "100%", overflowY: "auto" },
      },
      [
        review(props, false, () => {
          state.reviewExpanded.value = true;
        }),
      ]
    );
  return h(
    "p",
    { "data-adapttable-part": "assistant-approval-elsewhere" },
    resolveFeatureLabels(props.labels, ASSISTANT_GROUPS)
      .approvalWaitingElsewhere
  );
}
function contents(
  props: TableAssistantChromeProps,
  state: ChromeState,
  mode: Mode
) {
  const copy = resolveFeatureLabels(props.labels, ASSISTANT_GROUPS);
  const fullReview =
    pendingApproval(props)?.presentation === "widget" &&
    state.reviewExpanded.value;
  return h(
    "div",
    {
      ref: state.surface,
      "data-adapttable-part": "assistant-surface",
      dir: props.dir,
      style: {
        "--adapttable-assistant-accent": props.accent,
        display: "flex",
        flexDirection: "column",
        gap: "0.5em",
        minHeight: 0,
        height: "100%",
        // A long value or an address in an error wraps.
        overflowWrap: "break-word",
      },
      onKeydown: (event: KeyboardEvent) => {
        if (!state.active.value) return;
        // An input method's Escape ends a word, not the conversation.
        if (
          event.key === "Escape" &&
          !event.defaultPrevented &&
          !isComposingKey(event)
        ) {
          event.preventDefault();
          if (fullReview) state.reviewExpanded.value = false;
          else state.close();
        }
      },
    },
    [
      header(props, state),
      h(
        "div",
        {
          "data-adapttable-part": "assistant-conversation-region",
          style: {
            position: "relative",
            flex: "1 1 auto",
            minHeight: 0,
            display: "flex",
            flexDirection: "column",
          },
        },
        [
          fullReview
            ? h(
                "div",
                {
                  "data-adapttable-part": "assistant-approval-full",
                  style: { overflowY: "auto", height: "100%", minHeight: 0 },
                },
                [
                  review(props, true, undefined, () => {
                    state.reviewExpanded.value = false;
                  }),
                ]
              )
            : null,
          h(
            "span",
            {
              "data-adapttable-part": "assistant-status",
              role: "status",
              "aria-live": "polite",
              "aria-atomic": "true",
              style: liveStyle,
            },
            copy.assistantConnection(props.assistant.status)
          ),
          h(
            "div",
            {
              ref: state.conversation,
              "data-adapttable-part": "assistant-conversation",
              hidden: fullReview,
              style: {
                // Holds the hidden speaker names in its own scroll.
                position: "relative",
                overflowY: "auto",
                // Never sideways, for a mark that hangs over the edge.
                overflowX: "hidden",
                flex: "1 1 auto",
                minHeight: 0,
              },
              onScroll: state.onScroll,
            },
            [
              messages(props, state),
              props.note && !props.assistant.messages.length
                ? h(
                    "p",
                    { "data-adapttable-part": "assistant-empty-note" },
                    props.note
                  )
                : null,
              allowances(props),
            ]
          ),
          !fullReview && state.unseen.value
            ? h(
                "div",
                { style: { display: "flex", justifyContent: "center" } },
                [
                  button(
                    props,
                    copy.assistantNewMessages,
                    "assistant-jump-latest",
                    state.jump
                  ),
                ]
              )
            : null,
          !fullReview ? approval(props, state) : null,
        ]
      ),
      !fullReview ? status(props) : null,
      !fullReview
        ? h(AssistantComposer, {
            assistant: props.assistant,
            labels: copy,
            slots: props.slots,
            speech: props.speech,
            onSend: answerDraft(props, state),
            onExample: state.runExample.value,
          })
        : null,
      mode === "sheet"
        ? button(
            props,
            copy.assistantBackToTable,
            "assistant-back",
            state.close
          )
        : null,
    ]
  );
}
function surface(
  props: TableAssistantChromeProps,
  state: ChromeState,
  mode: Mode,
  contained: boolean
): VNodeChild {
  if (!props.open) return null;
  const common = {
    label: resolveFeatureLabels(props.labels, ASSISTANT_GROUPS).assistantTitle,
    className: props.className,
    children: contents(props, state, mode),
  };
  if (mode === "sheet")
    return props.slots.Sheet({
      ...common,
      part: "assistant-sheet",
      open: true,
      dir: props.dir,
      onClose: state.close,
    });
  if (mode === "floating")
    return props.slots.Window({
      ...common,
      part: "assistant-window",
      style: { ...assistantFloatingStyle(contained) },
    });
  return props.slots.Panel({ ...common, part: "assistant-panel" });
}
function draw(
  props: TableAssistantChromeProps,
  state: ChromeState
): VNodeChild {
  let mode = props.presentation ?? "panel";
  if (mode === "floating" && !state.fits.value) mode = "sheet";
  const contained =
    props.boundary !== undefined && props.boundary !== "viewport";
  // Mount the approval dialog last so it owns the top layer over a sheet.
  const children = [
    launcher(props, state, mode, contained),
    surface(props, state, mode, contained),
    modal(props, state),
  ];
  const target =
    props.boundary === undefined || props.boundary === "viewport"
      ? (state.container() ?? "body")
      : props.boundary.current;
  return mode === "floating" && state.active.value && target
    ? h(Teleport, { to: target }, [
        h("div", { dir: props.dir, style: { display: "contents" } }, children),
      ])
    : children;
}
/** @public */
export const TableAssistantChrome = /*#__PURE__*/ defineComponent(
  (props: TableAssistantChromeProps) => {
    const active = useScopeActivity();
    const generation = shallowRef(0);
    watch(
      [
        () => props.assistant.answer,
        () => assistantQuestion(props.assistant.messages),
      ],
      () => {
        generation.value += 1;
      },
      { flush: "sync" }
    );
    watch(
      active,
      (enabled, previous) => {
        if (!enabled && previous) generation.value += 1;
      },
      { flush: "sync" }
    );
    onScopeDispose(() => {
      generation.value += 1;
      props.speech?.stop();
    });
    const fits = shallowRef(true);
    const element = shallowRef<HTMLElement | null>(null);
    const anchor = shallowRef<HTMLElement | null>(null);
    const conversation = shallowRef<HTMLElement | null>(null);
    const unseen = shallowRef(false);
    const reviewExpanded = shallowRef(false);
    const container = useFullscreenContainer();
    watch(
      [
        () => approvalIdentity(pendingApproval(props)),
        () => pendingApproval(props)?.presentation,
        () => props.assistant.send,
        () => props.open,
        () => active.value,
      ],
      () => {
        reviewExpanded.value = false;
      },
      { flush: "sync" }
    );
    watch(
      reviewExpanded,
      (expanded) => {
        if (!active.value || !props.open) return;
        const selector = expanded
          ? '[data-adapttable-part="approval-review-back"]'
          : '[data-adapttable-part="approval-review-expand"], [data-adapttable-part="assistant-input"]';
        element.value?.querySelector<HTMLElement>(selector)?.focus();
      },
      { flush: "post" }
    );
    let atBottom = true;
    let previousFocus: HTMLElement | null = null;
    const jump = () => {
      if (conversation.value)
        conversation.value.scrollTop = conversation.value.scrollHeight;
      atBottom = true;
      unseen.value = false;
    };
    const close = () => {
      props.speech?.stop();
      props.onOpenChange(false);
    };
    const onScroll = () => {
      const current = conversation.value;
      if (!current) return;
      atBottom =
        current.scrollHeight - current.scrollTop - current.clientHeight < 24;
      if (atBottom) unseen.value = false;
    };
    watch(
      active,
      (enabled, previous, cleanup) => {
        if (!enabled) {
          if (previous) props.speech?.stop();
          return;
        }
        const resize = () => {
          fits.value = assistantFloatingFits(window.innerWidth);
        };
        resize();
        window.addEventListener("resize", resize);
        cleanup(() => window.removeEventListener("resize", resize));
      },
      { flush: "post", immediate: true }
    );
    watch(
      () => [props.open, active.value, element.value] as const,
      ([open, enabled], previous) => {
        if (!enabled) return;
        if (
          open &&
          element.value &&
          (previous?.[0] !== true || previous?.[2] !== element.value)
        ) {
          // A conversation that is open from the start has an opener too.
          if (
            (previous?.[0] !== true || !previousFocus) &&
            document.activeElement instanceof HTMLElement
          )
            previousFocus = document.activeElement;
          element.value
            .querySelector<HTMLElement>(
              '[data-adapttable-part="assistant-input"]'
            )
            ?.focus();
          jump();
        } else if (!open && previous?.[0] === true) {
          props.speech?.stop();
          const launch = anchor.value?.querySelector<HTMLElement>(
            '[data-adapttable-part="assistant-launcher"]'
          );
          (launch ?? previousFocus)?.focus();
        }
      },
      { flush: "post" }
    );
    watch(
      () => props.assistant.messages,
      () => {
        if (!props.open) return;
        if (atBottom) jump();
        else unseen.value = true;
      },
      { flush: "post" }
    );
    const focusComposer = (): void => {
      if (active.value && props.open)
        element.value
          ?.querySelector<HTMLElement>(
            '[data-adapttable-part="assistant-input"]'
          )
          ?.focus();
    };
    /**
     * Hands focus to the composer when what held it is about to go, and the
     * reader has not moved on by then.
     */
    const keepFocus = (parts: string): void => {
      const held = document.activeElement;
      if (!element.value?.contains(held) || !held?.closest(parts)) return;
      scheduleTick(() => {
        const now = document.activeElement;
        const lost =
          now === null || now === document.body || now.matches(":disabled");
        if (lost) focusComposer();
      });
    };
    // An undo or a permission taken back leaves with its own button. A reader
    // who taps keeps their place: the message box would open the keyboard.
    let tapped = false;
    const pressed = (event: Event): void => {
      const place =
        event.target instanceof Element &&
        event.target.closest<HTMLElement>("[data-adapttable-part]");
      const kinds = place && LEAVING[place.dataset.adapttablePart ?? ""];
      if (kinds && !tapped && element.value)
        holdFocusInPanel(element.value, kinds, "assistant-input");
    };
    const pointed = (event: Event): void => {
      tapped = "pointerType" in event && event.pointerType === "touch";
    };
    const keyed = (): void => {
      tapped = false;
    };
    watch(
      element,
      (panel, _previous, cleanup) => {
        if (!panel) return;
        panel.addEventListener("pointerdown", pointed, true);
        panel.addEventListener("keydown", keyed, true);
        panel.addEventListener("click", pressed, true);
        cleanup(() => {
          panel.removeEventListener("pointerdown", pointed, true);
          panel.removeEventListener("keydown", keyed, true);
          panel.removeEventListener("click", pressed, true);
        });
      },
      { flush: "post", immediate: true }
    );
    // The menu goes with the choice, and its button rests while the turn runs.
    // A kit's menu closes when this function changes, so it is kept while the
    // assistant runs its examples the same way: its view is a new object
    // after every change.
    const runner = computed(() => props.assistant.runSuggestion);
    const runExample = computed(() => {
      const run = runner.value;
      return (id: string): void => {
        void run.call(props.assistant, id);
        scheduleTick(focusComposer);
      };
    });
    // Both run before the redraw, while the control that goes is still there.
    watch(
      () => assistantTakesTurn(props.assistant),
      (busy) => {
        keepFocus(
          `[data-adapttable-part="assistant-${busy ? "examples-menu" : "stop"}"]`
        );
      }
    );
    watch(
      () => approvalIdentity(pendingApproval(props)),
      () => {
        keepFocus(
          '[data-adapttable-part="assistant-approval"],[data-adapttable-part="assistant-approval-full"]'
        );
        // A proposal takes room from the conversation, whose end stays in view.
        void nextTick(() => {
          if (props.open && atBottom) jump();
        });
      }
    );
    const state: ChromeState = {
      active,
      generation,
      fits,
      surface: element,
      anchor,
      conversation,
      unseen,
      reviewExpanded,
      container,
      runExample,
      close,
      jump,
      onScroll,
    };
    return () => draw(props, state);
  },
  {
    name: "TableAssistantChrome",
    props: {
      assistant: {
        type: Object as PropType<TableAssistantChromeProps["assistant"]>,
      },
      speech: { type: Object as PropType<TableAssistantChromeProps["speech"]> },
      open: {
        type: Boolean as PropType<TableAssistantChromeProps["open"]>,
        default: undefined,
      },
      onOpenChange: {
        type: Function as PropType<TableAssistantChromeProps["onOpenChange"]>,
      },
      presentation: {
        type: String as PropType<TableAssistantChromeProps["presentation"]>,
      },
      labels: { type: Object as PropType<TableAssistantChromeProps["labels"]> },
      accent: { type: String as PropType<TableAssistantChromeProps["accent"]> },
      receipts: {
        type: Boolean as PropType<TableAssistantChromeProps["receipts"]>,
        default: undefined,
      },
      className: {
        type: String as PropType<TableAssistantChromeProps["className"]>,
      },
      launcher: {
        type: Boolean as PropType<TableAssistantChromeProps["launcher"]>,
        default: undefined,
      },
      onSettings: {
        type: Function as PropType<TableAssistantChromeProps["onSettings"]>,
      },
      boundary: {
        type: [String, Object] as PropType<
          TableAssistantChromeProps["boundary"]
        >,
      },
      note: { type: String as PropType<TableAssistantChromeProps["note"]> },
      greeting: {
        type: String as PropType<TableAssistantChromeProps["greeting"]>,
      },
      avatars: {
        type: Object as PropType<TableAssistantChromeProps["avatars"]>,
      },
      messageAction: {
        type: Function as PropType<TableAssistantChromeProps["messageAction"]>,
      },
      approval: {
        type: Object as PropType<TableAssistantChromeProps["approval"]>,
      },
      dir: { type: String as PropType<TableAssistantChromeProps["dir"]> },
      slots: { type: Object as PropType<TableAssistantChromeProps["slots"]> },
    },
  }
);
