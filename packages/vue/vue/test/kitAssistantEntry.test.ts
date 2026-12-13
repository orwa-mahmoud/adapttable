import { describe, expect, it, vi } from "vitest";
import { type Component, createApp, h } from "vue";

import {
  createKitAssistantEntry,
  type KitAssistantEntryOptions,
} from "../src/assistant/kitAssistantEntry";

function entry(overrides: Partial<KitAssistantEntryOptions> = {}) {
  return createKitAssistantEntry({
    tableAssistantName: "KitTableAssistant",
    agentApprovalName: "KitAgentApproval",
    defaultAccent: "#123456",
    assistantSlots: {} as KitAssistantEntryOptions["assistantSlots"],
    approvalSlots: {} as KitAssistantEntryOptions["approvalSlots"],
    ...overrides,
  });
}

function mount(render: () => ReturnType<typeof h>): () => void {
  const root = document.createElement("div");
  document.body.append(root);
  const app = createApp({ render });
  app.mount(root);
  return () => {
    app.unmount();
    root.remove();
  };
}

describe("createKitAssistantEntry", () => {
  it("names the kit's components and builds both features over them", () => {
    const kit = entry();
    expect(kit.TableAssistant.name).toBe("KitTableAssistant");
    expect(kit.AgentApproval.name).toBe("KitAgentApproval");
    expect(kit.tableAssistant().id).toBeTruthy();
    expect(kit.agentApproval().id).toBeTruthy();
  });

  it("draws nothing for approval while no proposal is pending", () => {
    const kit = entry();
    const release = mount(() => h(kit.AgentApproval, {}));
    expect(document.body.textContent).toBe("");
    release();
  });

  it("lets a kit wrap the assistant chrome", () => {
    const wrap = vi.fn(() => () => h("aside", "wrapped"));
    const kit = entry({ wrapTableChrome: wrap });
    // The wrapper decides what draws, so no assistant is needed to reach it.
    const release = mount(() => h(kit.TableAssistant as Component));
    expect(wrap).toHaveBeenCalled();
    expect(document.body.textContent).toContain("wrapped");
    release();
  });
});
