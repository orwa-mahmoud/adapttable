/**
 * The approval strip above the table.
 *
 * It draws only for approvals the table owns, and what it draws comes from
 * the shared review model — so these tests cover the framing and the
 * exclusivity, and `approvalReview.test.ts` covers the counting.
 */

import { defaultLabels } from "@adapttable/core/binding";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { agentApprovalTestSlots } from "../internal/chromeTestSlots";
import {
  AgentApprovalChrome,
  type AgentApprovalPending,
} from "./AgentApprovalChrome";

function part(name: string) {
  return document.querySelector(`[data-adapttable-part="${name}"]`);
}

function parts(name: string) {
  return [...document.querySelectorAll(`[data-adapttable-part="${name}"]`)];
}

function pending(
  patch: Partial<AgentApprovalPending> = {}
): AgentApprovalPending {
  return {
    proposals: [{ rowKey: "r1", column: "salary", before: 100, after: 200 }],
    decisions: ["pending"],
    presentation: "table",
    approve: () => undefined,
    reject: () => undefined,
    ...patch,
  };
}

describe("when the strip draws at all", () => {
  it("draws nothing with no pending approval", () => {
    const { container } = render(
      <AgentApprovalChrome slots={agentApprovalTestSlots} />
    );
    expect(container).toBeEmptyDOMElement();
  });

  it("draws nothing for an approval another surface owns", () => {
    // The assistant window is reviewing this one. A second set of buttons
    // above the table would be a second answer to one question.
    const { container } = render(
      <AgentApprovalChrome
        slots={agentApprovalTestSlots}
        pending={pending({ presentation: "widget" })}
      />
    );
    expect(container).toBeEmptyDOMElement();
  });

  it("draws the review when the table owns it", () => {
    render(
      <AgentApprovalChrome
        slots={agentApprovalTestSlots}
        labels={defaultLabels}
        pending={pending()}
      />
    );
    expect(part("agent-approval")).not.toBeNull();
    expect(part("approval-review-summary")).toHaveTextContent(
      "1 proposed change"
    );
    // One proposal, one decision — "all" of one is noise.
    expect(part("agent-approval-approve")).toHaveTextContent("Approve");
    expect(part("agent-approval-reject")).toHaveTextContent("Reject");
  });
});

describe("what the reader can act on", () => {
  it("names the row and shows the change", () => {
    render(
      <AgentApprovalChrome
        slots={agentApprovalTestSlots}
        labels={defaultLabels}
        pending={pending({
          proposals: [
            {
              rowKey: "r1",
              rowLabel: "Ada Lovelace",
              column: "salary",
              before: 100,
              after: 200,
            },
          ],
        })}
      />
    );
    expect(part("approval-review-change")).toHaveTextContent(
      "Ada Lovelace · salary: 100 → 200"
    );
  });

  it("says Unavailable rather than drawing an empty cell", () => {
    render(
      <AgentApprovalChrome
        slots={agentApprovalTestSlots}
        labels={defaultLabels}
        pending={pending({
          proposals: [
            {
              rowKey: "r1",
              column: "ssn",
              beforeUnavailable: true,
              after: "x",
            },
          ],
        })}
      />
    );
    expect(part("approval-review-change")).toHaveTextContent("Unavailable → x");
  });

  it("offers per-row controls only when the write can be split", () => {
    const decideAt = vi.fn();
    const two = [
      { rowKey: "r1", column: "salary", before: 100, after: 200 },
      { rowKey: "r2", column: "salary", before: 110, after: 210 },
    ];
    const { rerender } = render(
      <AgentApprovalChrome
        slots={agentApprovalTestSlots}
        labels={defaultLabels}
        pending={pending({ proposals: two, decisions: ["pending", "pending"] })}
      />
    );
    expect(parts("approval-review-row-approve")).toHaveLength(0);

    rerender(
      <AgentApprovalChrome
        slots={agentApprovalTestSlots}
        labels={defaultLabels}
        pending={pending({
          proposals: two,
          decisions: ["pending", "pending"],
          decideAt,
        })}
      />
    );
    fireEvent.click(part("approval-review-row-approve")!);
    expect(decideAt).toHaveBeenCalledWith(0, true);
  });

  it("gives one change one decision, not two pairs of buttons", () => {
    // Per-row controls exist to take three raises and leave the fourth.
    // Beside a single proposal they repeat the pair below them.
    render(
      <AgentApprovalChrome
        slots={agentApprovalTestSlots}
        labels={defaultLabels}
        pending={pending({ decideAt: vi.fn() })}
      />
    );

    expect(parts("approval-review-row-approve")).toHaveLength(0);
    expect(part("agent-approval-approve")).toBeTruthy();
  });

  it("shows three changes, then opens the rest in place", () => {
    const many = Array.from({ length: 6 }, (_, index) => ({
      rowKey: `r${String(index)}`,
      column: "salary",
      after: index,
    }));
    render(
      <AgentApprovalChrome
        slots={agentApprovalTestSlots}
        labels={defaultLabels}
        pending={pending({
          proposals: many,
          decisions: many.map(() => "pending" as const),
        })}
      />
    );
    expect(parts("agent-approval-row")).toHaveLength(3);
    expect(part("approval-review-expand")).toHaveTextContent(
      "Review all 6 changes"
    );

    fireEvent.click(part("approval-review-expand")!);
    expect(parts("agent-approval-row")).toHaveLength(6);
    // And back, without a second overlay opening anywhere.
    fireEvent.click(part("approval-review-back")!);
    expect(parts("agent-approval-row")).toHaveLength(3);
  });

  it("describes an operation by name and arguments, inventing no rows", () => {
    render(
      <AgentApprovalChrome
        slots={agentApprovalTestSlots}
        labels={defaultLabels}
        pending={pending({
          proposals: [],
          decisions: [],
          operation: {
            capability: "staff.activateAll",
            title: "Activate everyone",
            arguments: { status: "Active" },
          },
        })}
      />
    );
    expect(part("approval-review-operation-name")).toHaveTextContent(
      "Activate everyone"
    );
    // Pairs a reader can read, not the JSON the capability will receive.
    const args = part("approval-review-operation-arguments")!;
    // A long value wraps in its own column.
    expect(args).toHaveStyle({ overflowWrap: "anywhere" });
    expect(args).toHaveTextContent("Status");
    expect(args).toHaveTextContent("Active");
    expect(args.textContent).not.toContain("{");
    expect(parts("agent-approval-row")).toHaveLength(0);
    expect(parts("approval-review-row-approve")).toHaveLength(0);
  });
});

describe("keyboard and focus", () => {
  it("moves focus into the reject control and Escape rejects", () => {
    const reject = vi.fn();
    render(
      <AgentApprovalChrome
        slots={agentApprovalTestSlots}
        labels={defaultLabels}
        pending={pending({ reject })}
      />
    );
    expect(document.activeElement).toBe(part("agent-approval-reject"));

    fireEvent.keyDown(part("agent-approval")!, { key: "Escape" });
    expect(reject).toHaveBeenCalledTimes(1);
  });

  it("does not treat Enter as a silent confirm", () => {
    const approve = vi.fn();
    render(
      <AgentApprovalChrome
        slots={agentApprovalTestSlots}
        labels={defaultLabels}
        pending={pending({ approve })}
      />
    );
    fireEvent.keyDown(part("agent-approval")!, { key: "Enter" });
    expect(approve).not.toHaveBeenCalled();
  });
});

/** The next frame, by which the focus has settled. */
const nextFrame = () =>
  act(
    () =>
      new Promise<void>((resolve) => {
        requestAnimationFrame(() => resolve());
      })
  );

describe("where the focus goes once a change is decided", () => {
  const strip = (waiting: boolean) => (
    <>
      <input aria-label="search" />
      <input aria-label="other" />
      <AgentApprovalChrome
        slots={agentApprovalTestSlots}
        labels={defaultLabels}
        {...(waiting ? { pending: pending() } : {})}
      />
    </>
  );

  it("returns to where the reader was", async () => {
    const { rerender } = render(strip(false));
    act(() => screen.getByLabelText("search").focus());
    rerender(strip(true));
    expect(part("agent-approval-reject")).toHaveFocus();

    rerender(strip(false));
    await nextFrame();
    expect(screen.getByLabelText("search")).toHaveFocus();
  });

  it("stays with a reader who has moved on", async () => {
    const { rerender } = render(strip(false));
    act(() => screen.getByLabelText("search").focus());
    rerender(strip(true));
    act(() => screen.getByLabelText("other").focus());

    rerender(strip(false));
    await nextFrame();
    expect(screen.getByLabelText("other")).toHaveFocus();
  });
});
