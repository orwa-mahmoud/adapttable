/** The assistant's structure, keyboard behavior and announcements; controls belong to the kit. */
import {
  ADAPTTABLE_SLOT_TABLE,
  type TableAssistantProps,
} from "@adapttable/angular";
import { type AgentApprovalPending } from "@adapttable/core";
import {
  type AgentApprovalButtonProps,
  approvalReview,
  ASSISTANT_LABELS,
  ASSISTANT_LAUNCHER_MARK_STYLE,
  ASSISTANT_LAUNCHER_WAITING_STYLE,
  assistantBadgeTone,
  assistantComposerState,
  assistantLauncherName,
  assistantQuestion,
  assistantRejoinable,
  type AssistantStrings,
  assistantWithGreeting,
  focusedElement,
  resolveFeatureLabels,
} from "@adapttable/core/binding";
import { NgTemplateOutlet } from "@angular/common";
import {
  afterNextRender,
  afterRenderEffect,
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  effect,
  type ElementRef,
  inject,
  InjectionToken,
  Injector,
  input,
  type Signal,
  signal,
  type TemplateRef,
  viewChild,
} from "@angular/core";

import { AdaptLiveRegion } from "../a11y/liveRegion";
import { AdaptControl } from "../control";
import {
  AdaptApprovalReviewChrome,
  type AgentApprovalListProps,
  type ApprovalReviewSlots,
} from "../editing/approvalReviewChrome";
import { AdaptComposingKeys } from "../focus/composingKeys";
import {
  AdaptAssistantComposer,
  type AssistantComposerProps,
} from "./assistantComposer";
import {
  ASSISTANT_CLOSE_ICON,
  ASSISTANT_SETTINGS_ICON,
  assistantKindIcon,
} from "./assistantIcons";
import {
  AdaptAssistantAlwaysAllowed,
  AdaptAssistantMessage,
  AdaptAssistantWorking,
  AdaptSpeakerMark,
} from "./assistantMessages";
import {
  floatingStyle,
  injectAssistantFloatingFits,
  launcherStyle,
} from "./assistantPlacement";
import type {
  TableAssistantButtonProps,
  TableAssistantSlots,
} from "./assistantSlots";
import { injectConversationScroll } from "./conversationScroll";

const ASSISTANT_GROUPS = [ASSISTANT_LABELS] as const;

export type { TableAssistantProps } from "@adapttable/angular";
export type { TableAssistantBoundary } from "@adapttable/core/binding";
export { assistantIsBusy } from "@adapttable/core/binding";

const ASSISTANT_SURFACE_PARTS = {
  floating: "assistant-window",
  sheet: "assistant-sheet",
  panel: "assistant-panel",
};

const ASSISTANT_CONTROLS = /* @__PURE__ */ new InjectionToken<
  Signal<TableAssistantSlots>
>("ASSISTANT_CONTROLS");

/** Adapts the review's decision roles to the assistant kit's button vocabulary. */
@Component({
  selector: "adapt-assistant-approval-button",
  imports: [AdaptControl],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: "display: contents" },
  template: `<ng-container
    [adaptControl]="slots().Button"
    [adaptControlProps]="button()"
  />`,
})
export class AdaptAssistantApprovalButton {
  readonly props = input.required<AgentApprovalButtonProps>();
  protected readonly slots = inject(ASSISTANT_CONTROLS);
  protected readonly button = computed((): TableAssistantButtonProps => {
    const props = this.props();
    let variant: TableAssistantButtonProps["variant"] = "subtle";
    if (props.part.endsWith("-approve")) variant = "primary";
    else if (props.part.endsWith("-reject")) variant = "secondary";
    return { ...props, variant };
  });
}

/** Structural list only: the assistant's kit buttons own all decisions. */
@Component({
  selector: "adapt-assistant-approval-list",
  imports: [NgTemplateOutlet],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<ul
    [attr.data-adapttable-part]="props().part"
    [attr.aria-label]="props().label"
    [class]="props().className"
    style="list-style:none;margin:0;padding:0"
  >
    @if (props().children; as children) {
      <ng-container [ngTemplateOutlet]="children" />
    }
  </ul>`,
})
export class AdaptAssistantApprovalList {
  readonly props = input.required<AgentApprovalListProps>();
}

/** Structural assistant props plus the kit controls. @public */
export interface TableAssistantChromeProps extends TableAssistantProps {
  readonly slots: TableAssistantSlots;
}

/** What still takes something back, nearest first. */
const UNDO_BUTTONS = [
  "assistant-receipt-undo-button",
  "assistant-receipts-undo-all-button",
];

/** Where an approval is answered: in the panel, or in a dialog above it. */
const APPROVAL_REVIEWS = [
  "assistant-approval",
  "assistant-approval-full",
  "assistant-approval-modal-content",
]
  .map((part) => `[data-adapttable-part="${part}"]`)
  .join();

/** A complete conversation, presented beside the table or in the kit's own overlay. @public */
@Component({
  selector: "adapt-table-assistant-chrome",
  providers: [
    {
      provide: ASSISTANT_CONTROLS,
      useFactory: () => inject(AdaptTableAssistantChrome).slots,
    },
  ],
  imports: [
    AdaptComposingKeys,
    AdaptControl,
    AdaptLiveRegion,
    AdaptAssistantComposer,
    AdaptAssistantMessage,
    AdaptAssistantAlwaysAllowed,
    AdaptAssistantWorking,
    AdaptSpeakerMark,
    AdaptApprovalReviewChrome,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: "display: contents" },
  templateUrl: "./tableAssistantChrome.html",
})
export class AdaptTableAssistantChrome {
  /** Framework-neutral conversation and presentation options. */
  readonly props = input.required<TableAssistantProps>();
  /** Kit controls; none have a native fallback in this binding. */
  readonly slots = input.required<TableAssistantSlots>();
  private readonly fits = injectAssistantFloatingFits();
  private readonly contents = viewChild<TemplateRef<unknown>>("contents");
  private readonly launcherContent =
    viewChild<TemplateRef<unknown>>("launcherContent");
  private readonly modalContent =
    viewChild<TemplateRef<unknown>>("modalContent");
  private readonly surface = viewChild<ElementRef<HTMLElement>>("surface");
  private readonly launcherAnchor =
    viewChild<ElementRef<HTMLElement>>("launcherAnchor");
  private readonly conversation =
    viewChild<ElementRef<HTMLElement>>("conversation");
  protected readonly expanded = signal(false);
  protected readonly scroll = injectConversationScroll(
    computed(() => this.props().assistant.messages.length),
    computed(() => this.conversation()?.nativeElement)
  );
  protected readonly copy: Signal<AssistantStrings> = computed(() =>
    resolveFeatureLabels(this.props().labels, ASSISTANT_GROUPS)
  );
  protected readonly title = computed(() => this.copy().assistantTitle);
  protected readonly resolved = computed(() => {
    const mode = this.props().presentation ?? "panel";
    return mode === "floating" && !this.fits() ? "sheet" : mode;
  });
  protected readonly status = computed(() =>
    this.copy().assistantConnection(this.props().assistant.status)
  );
  protected readonly badge = computed(() => ({
    label: this.copy().assistantConnection(this.props().assistant.status),
    part: "assistant-connection",
    tone: assistantBadgeTone(this.props().assistant.status),
  }));
  protected readonly messages = computed(() =>
    assistantWithGreeting(
      this.props().assistant.messages,
      this.props().greeting,
      this.props().labels
    )
  );
  /** Hosts may return fresh action objects; resolve them only when source props change. */
  protected readonly messageRows = computed(() => {
    const props = this.props();
    const messages = this.messages();
    const undo = props.assistant.undo;
    return messages.map((message, index) => ({
      message,
      leads: messages[index - 1]?.role !== message.role,
      action: props.messageAction?.(message),
      undo: undo?.messageId === message.id ? undo : undefined,
      onAnswer: message.question ? props.assistant.answer : undefined,
    }));
  });
  /**
   * The write waiting on the reader: the one the host passes, else the one the
   * assistant read from the table behind its session.
   */
  protected readonly approval = computed(
    (): AgentApprovalPending | null =>
      this.props().approval ?? this.props().assistant.approval ?? null
  );
  protected readonly working = computed(
    () =>
      Boolean(this.props().assistant.busy) &&
      !assistantQuestion(this.messages()) &&
      !this.approval()
  );
  protected readonly widgetApproval = computed(
    (): AgentApprovalPending | null =>
      this.approval()?.presentation === "widget" ? this.approval() : null
  );
  protected readonly review = computed(() =>
    approvalReview(this.widgetApproval(), this.props().labels)
  );
  protected readonly modalReview = computed(() =>
    approvalReview(
      this.approval()?.presentation === "modal" ? this.approval() : null,
      this.props().labels
    )
  );
  protected readonly reviewSlots = computed((): ApprovalReviewSlots => ({
    Approve: AdaptAssistantApprovalButton,
    Reject: AdaptAssistantApprovalButton,
    Action: AdaptAssistantApprovalButton,
    List: AdaptAssistantApprovalList,
  }));
  protected readonly modalSheet = computed(() => {
    const review = this.modalReview();
    const children = this.modalContent();
    const approval = this.approval();
    return review && children && approval
      ? {
          label: review.summary,
          part: "assistant-approval-modal",
          open: true,
          onClose: approval.reject,
          children,
          ...(this.props().dir ? { dir: this.props().dir } : {}),
        }
      : null;
  });
  protected readonly launcherMark = ASSISTANT_LAUNCHER_MARK_STYLE;
  protected readonly launcherWaiting = ASSISTANT_LAUNCHER_WAITING_STYLE;
  protected readonly launcherPlacement = computed(() =>
    this.resolved() === "panel"
      ? { display: "contents" }
      : launcherStyle(this.props().boundary ?? "viewport")
  );
  protected readonly launcherButton = computed(
    (): TableAssistantButtonProps => ({
      label: assistantLauncherName(this.props().labels, !!this.approval()),
      part: "assistant-launcher",
      variant: "subtle",
      iconOnly: true,
      tooltip: this.copy().assistantOpen,
      icon: this.launcherContent() ?? null,
      onClick: () => {
        this.props().onOpenChange(true);
      },
    })
  );
  protected readonly surfaceComponent = computed(() => {
    if (this.resolved() === "floating") return this.slots().Window;
    if (this.resolved() === "sheet") return this.slots().Sheet;
    return this.slots().Panel;
  });
  /** The table this assistant is composed in; none when mounted by itself. */
  private readonly table = inject(ADAPTTABLE_SLOT_TABLE, { optional: true });
  protected readonly surfaceProps = computed(() => {
    const children = this.contents();
    if (!children) return null;
    const common = {
      label: this.title(),
      part: ASSISTANT_SURFACE_PARTS[this.resolved()],
      children,
      ...(this.props().className ? { className: this.props().className } : {}),
    };
    if (this.resolved() === "floating")
      return {
        ...common,
        style: floatingStyle(this.props().boundary ?? "viewport"),
      };
    if (this.resolved() === "sheet") {
      // A kit may draw its sheet outside the table, where it inherits none.
      const dir = this.props().dir ?? this.table?.dir?.();
      return {
        ...common,
        open: true,
        onClose: this.close,
        ...(dir ? { dir } : {}),
      };
    }
    return common;
  });
  private voiceWasOpen = false;
  protected readonly close = () => {
    this.props().speech?.stop();
    this.voiceWasOpen = false;
    this.props().onOpenChange(false);
  };
  protected readonly expand = () => {
    this.expanded.set(true);
  };
  protected readonly back = () => {
    this.expanded.set(false);
  };
  protected readonly undoTurn = async () => {
    await this.props().assistant.undoTurn?.();
    this.keepFocusAt(...UNDO_BUTTONS);
  };
  protected readonly undoAction = async (key: string) => {
    await this.props().assistant.undoAction?.(key);
    this.keepFocusAt(...UNDO_BUTTONS);
  };
  protected readonly closeButton = computed((): TableAssistantButtonProps => ({
    label: this.copy().assistantClose,
    tooltip: this.copy().assistantClose,
    part: "assistant-close",
    variant: "subtle",
    icon: ASSISTANT_CLOSE_ICON,
    iconOnly: true,
    onClick: this.close,
  }));
  protected readonly settingsButton = computed(
    (): TableAssistantButtonProps => ({
      label: this.copy().assistantSettings,
      tooltip: this.copy().assistantSettings,
      part: "assistant-settings",
      variant: "subtle",
      icon: ASSISTANT_SETTINGS_ICON,
      iconOnly: true,
      onClick: () => {
        this.props().onSettings?.();
      },
    })
  );
  protected readonly jumpButton = computed((): TableAssistantButtonProps => ({
    label: this.copy().assistantNewMessages,
    part: "assistant-jump-latest",
    variant: "secondary",
    onClick: this.scroll.jumpToLatest,
  }));
  protected readonly backButton = computed((): TableAssistantButtonProps => ({
    label: this.copy().assistantBackToTable,
    part: "assistant-back",
    variant: "subtle",
    onClick: this.close,
  }));
  protected readonly rejoinButton = computed((): TableAssistantButtonProps => ({
    label: this.copy().assistantRejoin,
    part: "assistant-rejoin",
    variant: "secondary",
    onClick: () => {
      void this.props().assistant.resume?.();
    },
  }));
  protected readonly rejoinable = computed(() =>
    assistantRejoinable(this.props().assistant)
  );
  protected readonly error = computed(() => {
    const assistant = this.props().assistant;
    return (
      (assistant.errorCode === undefined
        ? undefined
        : this.copy().assistantUnresolved(assistant.errorCode)) ??
      assistant.error
    );
  });
  protected readonly composer = computed((): AssistantComposerProps => {
    const props = this.props();
    const assistant = props.assistant;
    const state = assistantComposerState(assistant);
    return {
      labels: this.copy(),
      status: assistant.status,
      ...(state.busy === undefined ? {} : { busy: state.busy }),
      draft: assistant.draft,
      setDraft: assistant.setDraft,
      onSend: state.send,
      onStop: assistant.stop,
      sticky: this.resolved() !== "panel",
      ...(state.answering
        ? {
            answering: true,
            placeholder: this.copy().assistantAnswerPlaceholder,
          }
        : {}),
      ...(props.speech ? { speech: props.speech } : {}),
      examples: {
        label: this.copy().assistantExamples,
        items: assistant.suggestions.map((item) => ({
          id: item.id,
          title: item.title,
          ...(item.description ? { description: item.description } : {}),
          icon: assistantKindIcon(item.kind) ?? null,
          part: "assistant-examples-item",
        })),
        onSelect: (id) => {
          void assistant.runSuggestion(id);
        },
      },
    };
  });
  constructor() {
    inject(DestroyRef).onDestroy(() => {
      this.props().speech?.stop();
    });
    effect(() => {
      const props = this.props();
      if (this.voiceWasOpen && !props.open) props.speech?.stop();
      this.voiceWasOpen = props.open;
    });
    effect(() => {
      if (!this.review()) this.expanded.set(false);
    });
    // The answered review takes its buttons with it. Read before it is drawn
    // without them, so whoever pressed one goes on to the message box.
    let answered = false;
    effect(() => {
      if (this.review() ?? this.modalReview()) return;
      answered = this.reviewHoldsFocus();
    });
    afterRenderEffect(() => {
      if ((this.review() ?? this.modalReview()) || !answered) return;
      answered = false;
      const held = focusedElement();
      if (held !== null && held !== document.body) return;
      (this.messageBox() ?? this.launcher())?.focus({ preventScroll: true });
    });
    // Read alone: a turn's other changes must not cancel the pending focus.
    const isOpen = computed(() => this.props().open);
    let wasOpen: boolean | undefined;
    let previousSurface: HTMLElement | undefined;
    let restorePending = false;
    afterRenderEffect((onCleanup) => {
      const open = isOpen();
      const surface = this.surface()?.nativeElement;
      const anchor = this.launcherAnchor()?.nativeElement;
      if (open) restorePending = false;
      if (
        open &&
        surface &&
        (wasOpen !== true || previousSurface !== surface)
      ) {
        const composer = this.messageBox();
        composer?.focus();
        // A kit may activate its focus trap after the embedded view mounts.
        // Finish opening after that activation; never refocus during a turn.
        const frame = requestAnimationFrame(() => {
          if (this.props().open && this.surface()?.nativeElement === surface)
            composer?.focus();
        });
        onCleanup(() => cancelAnimationFrame(frame));
      }
      if (
        !open &&
        (wasOpen !== false || previousSurface !== surface || restorePending)
      ) {
        restorePending = true;
        let observer: MutationObserver | undefined;
        const focusLauncher = () => {
          if (this.props().open) return;
          const target = this.launcher();
          target?.focus({ preventScroll: true });
          restorePending = !target?.matches(":focus");
          if (!restorePending) observer?.disconnect();
        };
        focusLauncher();
        const frame = requestAnimationFrame(focusLauncher);
        // Native modals can keep the page inert until their exit animation
        // finishes. Restore focus when that lock is released, not mid-exit.
        const locked = anchor?.closest("[inert]");
        if (locked && restorePending) {
          observer = new MutationObserver(focusLauncher);
          observer.observe(locked, {
            attributes: true,
            attributeFilter: ["inert"],
          });
        }
        onCleanup(() => {
          cancelAnimationFrame(frame);
          observer?.disconnect();
        });
      }
      wasOpen = open;
      previousSurface = surface;
    });
  }

  private readonly injector = inject(Injector);

  /** Take a permission back; its button leaves with it. */
  protected readonly revoke = (capability: string): void => {
    this.props().assistant.revokeAlwaysAllow?.(capability);
    this.keepFocusAt("assistant-always-allowed-revoke");
  };

  /**
   * Keep the keyboard in the panel once the button it pressed is gone or off:
   * on the first of its kind still there, else in the message box.
   */
  private keepFocusAt(...parts: readonly string[]): void {
    if (this.tapped) return;
    afterNextRender(
      () => {
        const held = focusedElement();
        if (
          held !== null &&
          held !== document.body &&
          !held.matches(":disabled")
        )
          return;
        const surface = this.surface()?.nativeElement;
        const next = parts
          .map((part) =>
            surface?.querySelector<HTMLElement>(
              `[data-adapttable-part="${part}"]:not(:disabled)`
            )
          )
          .find(Boolean);
        (next ?? this.messageBox())?.focus({ preventScroll: true });
      },
      { injector: this.injector }
    );
  }

  private launcher(): HTMLElement | null | undefined {
    return this.launcherAnchor()?.nativeElement.querySelector<HTMLElement>(
      '[data-adapttable-part="assistant-launcher"]'
    );
  }

  private messageBox(): HTMLElement | null | undefined {
    return this.surface()?.nativeElement.querySelector<HTMLElement>(
      '[data-adapttable-part="assistant-input"]'
    );
  }

  /**
   * Whether a button of the review holds focus. After a tap it does not count:
   * the message box would open the keyboard of a phone.
   */
  private reviewHoldsFocus(): boolean {
    if (this.tapped) return false;
    const anchor = this.launcherAnchor()?.nativeElement;
    const held = anchor && focusedElement(anchor.ownerDocument);
    return held?.closest(APPROVAL_REVIEWS) != null;
  }

  /** The surface, or the review above it, was last used by touch. */
  protected tapped = false;
  protected onPointerDown(event: PointerEvent): void {
    this.tapped = event.pointerType === "touch";
  }

  /**
   * Written as a method, since Angular cancels the event of a template
   * statement that evaluates to `false`.
   */
  protected onReviewKeyDown(): void {
    this.tapped = false;
  }

  protected onKeyDown(event: KeyboardEvent): void {
    this.tapped = false;
    if (event.key !== "Escape" || event.defaultPrevented) return;
    // An approval dialog open above the panel owns Escape, even before it
    // has taken focus from the composer.
    if (this.modalReview()) return;
    event.preventDefault();
    this.close();
  }
}
