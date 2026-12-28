/** Shared approval structure. All decisions and list surfaces are kit slots. */
import { type AgentApprovalPending, type TableLabels } from "@adapttable/core";
import {
  approvalArgumentPairs,
  approvalProposalText,
  approvalReview,
  ASSISTANT_LABELS,
  focusedElement,
  resolveFeatureLabels,
} from "@adapttable/core/binding";
import {
  defineComponent,
  h,
  nextTick,
  type PropType,
  shallowRef,
  useId,
  watch,
} from "vue";

import { useScopeActivity } from "../store";
import { approvalIdentity } from "./approvalIdentity";
import type { AgentApprovalProps, ApprovalReviewSlots } from "./contracts";

const APPROVAL_GROUPS = [ASSISTANT_LABELS] as const;

/** @public */
export interface ApprovalReviewChromeProps {
  readonly pending: AgentApprovalPending;
  readonly labels?: TableLabels;
  readonly slots: ApprovalReviewSlots;
  readonly expanded?: boolean;
  /** Delegate expansion to a containing surface; omitted keeps an inline review. */
  readonly onExpand?: () => void;
  /** Return from a controlled full review to its conversation. */
  readonly onBack?: () => void;
  readonly className?: string;
  readonly buttonClassName?: string;
}
/** @public */
export const ApprovalReviewChrome = /*#__PURE__*/ defineComponent(
  (props: ApprovalReviewChromeProps) => {
    const active = useScopeActivity();
    const expanded = shallowRef(false);
    const heading = useId();
    const generation = shallowRef(0);
    watch(
      active,
      (enabled) => {
        if (!enabled) generation.value += 1;
      },
      { flush: "sync" }
    );
    watch(
      [() => approvalIdentity(props.pending), () => props.pending.presentation],
      () => {
        expanded.value = false;
      }
    );
    // Let Vue deliver a replacement approval before an old DOM event can decide it.
    const runDecision = async (
      pending: AgentApprovalPending,
      action: () => void,
      owner: number
    ) => {
      await Promise.resolve();
      await nextTick();
      if (
        active.value &&
        generation.value === owner &&
        props.pending === pending
      )
        action();
    };
    const decide = (pending: AgentApprovalPending, action: () => void) => {
      const owner = generation.value;
      return () => {
        void runDecision(pending, action, owner);
      };
    };
    const rowDecision = (
      pending: AgentApprovalPending,
      index: number,
      approved: boolean
    ) => decide(pending, () => pending.decideAt?.(index, approved));
    return () => {
      const pending = props.pending;
      const review = approvalReview(pending, props.labels);
      if (!review) return null;
      const copy = resolveFeatureLabels(props.labels, APPROVAL_GROUPS);
      const full = props.expanded ?? expanded.value;
      const uncontrolled = props.expanded === undefined;
      const controls = props.slots;
      const onExpand = props.onExpand;
      const onBack = props.onBack;
      const button = (label: string, part: string, onClick: () => void) => ({
        label,
        part,
        className: props.buttonClassName,
        onClick,
      });
      const rows = (full ? review.items : review.preview).map(
        ({ id, index, proposal, decision }) => {
          const text = approvalProposalText(proposal, props.labels);
          return h(
            "li",
            {
              key: id,
              "data-adapttable-part": "agent-approval-row",
              "data-decision": decision,
              "aria-label": text,
            },
            [
              h(
                "span",
                { "data-adapttable-part": "approval-review-change" },
                text
              ),
              review.perItem && review.items.length > 1
                ? h(
                    "span",
                    { "data-adapttable-part": "approval-review-row-actions" },
                    [
                      controls.Reject(
                        button(
                          copy.rejectProposal,
                          "approval-review-row-reject",
                          rowDecision(pending, index, false)
                        )
                      ),
                      controls.Approve(
                        button(
                          copy.approveProposal,
                          "approval-review-row-approve",
                          rowDecision(pending, index, true)
                        )
                      ),
                    ]
                  )
                : null,
            ]
          );
        }
      );
      const operation = review.operation;
      const pairs = approvalArgumentPairs(operation?.arguments);
      return h(
        "div",
        {
          "data-adapttable-part": "approval-review",
          "aria-labelledby": heading,
          class: props.className,
          // A long argument wraps, in a dialog and above the table too.
          style: { overflowWrap: "break-word" },
        },
        [
          h(
            "p",
            { id: heading, "data-adapttable-part": "approval-review-summary" },
            review.summary
          ),
          review.tally
            ? h(
                "p",
                { "data-adapttable-part": "approval-review-tally" },
                review.tally
              )
            : null,
          operation
            ? h(
                "div",
                { "data-adapttable-part": "approval-review-operation" },
                [
                  h(
                    "span",
                    {
                      "data-adapttable-part": "approval-review-operation-name",
                    },
                    operation.title ?? operation.capability
                  ),
                  h(
                    "dl",
                    {
                      "data-adapttable-part":
                        "approval-review-operation-arguments",
                    },
                    pairs.flatMap((pair) => [
                      h("dt", pair.name),
                      h("dd", pair.value),
                    ])
                  ),
                ]
              )
            : null,
          rows.length
            ? h(
                "div",
                {
                  "data-adapttable-part": "approval-review-scroll",
                  style: {
                    overflowY: "auto",
                    maxHeight: full ? undefined : "16em",
                    minHeight: 0,
                  },
                },
                [
                  controls.List({
                    part: "agent-approval-list",
                    label: review.summary,
                    className: props.className,
                    children: rows,
                  }),
                ]
              )
            : null,
          review.truncated && !full
            ? controls.Action(
                button(
                  review.reviewAllLabel ?? copy.assistantDetail,
                  "approval-review-expand",
                  decide(pending, () => {
                    if (props.onExpand !== onExpand) return;
                    if (onExpand) onExpand();
                    else if (uncontrolled && props.expanded === undefined)
                      expanded.value = true;
                  })
                )
              )
            : null,
          full && (props.onBack || props.expanded === undefined)
            ? controls.Action(
                button(
                  copy.backToConversation,
                  "approval-review-back",
                  decide(pending, () => {
                    if (props.onBack !== onBack) return;
                    if (onBack) onBack();
                    else expanded.value = false;
                  })
                )
              )
            : null,
          h("div", { "data-adapttable-part": "approval-review-actions" }, [
            pending.alwaysAllow
              ? controls.Action(
                  button(
                    copy.alwaysAllowProposal,
                    "agent-approval-always-allow",
                    decide(pending, () => pending.alwaysAllow?.())
                  )
                )
              : null,
            controls.Reject(
              button(
                review.rejectLabel,
                "agent-approval-reject",
                decide(pending, pending.reject)
              )
            ),
            controls.Approve(
              button(
                review.approveLabel,
                "agent-approval-approve",
                decide(pending, pending.approve)
              )
            ),
          ]),
        ]
      );
    };
  },
  {
    name: "ApprovalReviewChrome",
    props: {
      pending: {
        type: Object as PropType<ApprovalReviewChromeProps["pending"]>,
      },
      labels: { type: Object as PropType<ApprovalReviewChromeProps["labels"]> },
      slots: { type: Object as PropType<ApprovalReviewChromeProps["slots"]> },
      expanded: {
        type: Boolean as PropType<ApprovalReviewChromeProps["expanded"]>,
        default: undefined,
      },
      onExpand: {
        type: Function as PropType<ApprovalReviewChromeProps["onExpand"]>,
      },
      onBack: {
        type: Function as PropType<ApprovalReviewChromeProps["onBack"]>,
      },
      className: {
        type: String as PropType<ApprovalReviewChromeProps["className"]>,
      },
      buttonClassName: {
        type: String as PropType<ApprovalReviewChromeProps["buttonClassName"]>,
      },
    },
  }
);

/** @public */
export interface AgentApprovalChromeProps extends AgentApprovalProps {
  readonly slots: ApprovalReviewSlots;
}
/** @public */
export const AgentApprovalChrome = /*#__PURE__*/ defineComponent(
  (props: AgentApprovalChromeProps) => {
    const active = useScopeActivity();
    const region = shallowRef<HTMLElement>();
    const tableOwned = (): AgentApprovalPending | null =>
      props.pending?.presentation === "table" ? props.pending : null;
    let opener: HTMLElement | null = null;
    /** Back to where the reader was, unless they have gone elsewhere since. */
    const returnFocus = (): void => {
      const target = opener;
      opener = null;
      if (
        target?.isConnected &&
        focusedElement(target.ownerDocument) === target.ownerDocument.body
      )
        target.focus();
    };
    // A proposal arriving above the table takes focus to Reject, the safe
    // answer, so a keyboard reader lands on the decision.
    watch(
      () => approvalIdentity(tableOwned()),
      async (identity) => {
        const held = focusedElement();
        if (
          identity !== undefined &&
          held instanceof HTMLElement &&
          held !== document.body &&
          !region.value?.contains(held)
        )
          opener = held;
        await nextTick();
        if (identity === undefined) {
          returnFocus();
          return;
        }
        region.value
          ?.querySelector<HTMLElement>(
            '[data-adapttable-part="agent-approval-reject"]'
          )
          ?.focus();
      }
    );
    /** Escape belongs to this review, including when a kit button has focus. */
    const onKeydown = (event: KeyboardEvent): void => {
      if (event.key !== "Escape") return;
      const pending = tableOwned();
      if (!pending || !active.value) return;
      event.preventDefault();
      event.stopPropagation();
      pending.reject();
    };
    return () => {
      const pending = tableOwned();
      const summary = approvalReview(pending, props.labels)?.summary ?? "";
      return [
        h(
          "div",
          {
            "data-adapttable-part": "agent-approval-status",
            "aria-live": "polite",
            "aria-atomic": "true",
            style: {
              position: "absolute",
              width: "1px",
              height: "1px",
              overflow: "hidden",
              clipPath: "inset(50%)",
              whiteSpace: "nowrap",
            },
          },
          summary
        ),
        pending
          ? h(
              "section",
              {
                ref: region,
                "data-adapttable-part": "agent-approval",
                class: props.className,
                "aria-label": summary,
                tabindex: -1,
                onKeydown,
              },
              [h(ApprovalReviewChrome, { ...props, pending })]
            )
          : null,
      ];
    };
  },
  {
    name: "AgentApprovalChrome",
    props: {
      pending: {
        type: Object as PropType<AgentApprovalChromeProps["pending"]>,
      },
      labels: { type: Object as PropType<AgentApprovalChromeProps["labels"]> },
      slots: { type: Object as PropType<AgentApprovalChromeProps["slots"]> },
      className: {
        type: String as PropType<AgentApprovalChromeProps["className"]>,
      },
      buttonClassName: {
        type: String as PropType<AgentApprovalChromeProps["buttonClassName"]>,
      },
    },
  }
);
