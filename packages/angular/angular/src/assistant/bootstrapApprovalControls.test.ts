/**
 * The approval review drawn with the controls both Bootstrap kits use.
 */
import type { AgentApprovalPending } from "@adapttable/core";
import { TestBed } from "@angular/core/testing";
import { afterEach, expect, it, vi } from "vitest";

import { AdaptAgentApprovalChrome } from "../editing/agentApprovalChrome";
import { BOOTSTRAP_AGENT_APPROVAL_SLOTS } from "./bootstrapApprovalControls";

afterEach(() => {
  TestBed.resetTestingModule();
  document.body.replaceChildren();
});

it("lists what the assistant proposes and sends the reader's answer", async () => {
  const pending: AgentApprovalPending = {
    proposals: [
      {
        rowKey: "ada",
        rowLabel: "Ada",
        column: "salary",
        before: 100,
        after: 200,
      },
    ],
    decisions: ["pending"],
    presentation: "table",
    approve: vi.fn(),
    reject: vi.fn(),
    alwaysAllow: vi.fn(),
  };
  const fixture = TestBed.createComponent(AdaptAgentApprovalChrome);
  fixture.componentRef.setInput("slots", BOOTSTRAP_AGENT_APPROVAL_SLOTS);
  fixture.componentRef.setInput("pending", pending);
  const root: HTMLElement = fixture.nativeElement;
  document.body.append(root);
  fixture.detectChanges();
  await fixture.whenStable();
  const part = (name: string) =>
    root.querySelector<HTMLElement>(`[data-adapttable-part="${name}"]`);

  const list = part("agent-approval-list");
  expect(list?.tagName).toBe("UL");
  expect(list?.getAttribute("aria-label")).toBeTruthy();
  expect(list?.textContent).toContain("Ada");
  for (const name of ["agent-approval-approve", "agent-approval-reject"]) {
    expect(part(name)?.classList).toContain("btn");
    part(name)!.click();
  }
  expect(pending.approve).toHaveBeenCalledOnce();
  expect(pending.reject).toHaveBeenCalledOnce();
});
