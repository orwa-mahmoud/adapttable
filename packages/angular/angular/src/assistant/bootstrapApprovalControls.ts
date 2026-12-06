/** Bootstrap-styled controls for the shared approval review Chrome. */
import { NgTemplateOutlet } from "@angular/common";
import { ChangeDetectionStrategy, Component, input } from "@angular/core";

import type {
  AgentApprovalButtonProps,
  AgentApprovalListProps,
  AgentApprovalSlots,
} from "../editing/agentApprovalChrome";

/** Native approve and reject controls. @public */
@Component({
  selector: "adapt-approval-button",
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: "display: contents" },
  template: `
    <button
      class="btn btn-outline-secondary btn-sm"
      type="button"
      [attr.data-adapttable-part]="props().part"
      [class]="props().className"
      (click)="props().onClick()"
    >
      {{ props().label }}
    </button>
  `,
})
export class AdaptBootstrapApprovalButton {
  /** The localized label, part and decision callback. */
  readonly props = input.required<AgentApprovalButtonProps>();
}

/** Native quiet control, visually separate from the two decisions. @public */
@Component({
  selector: "adapt-approval-action",
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: "display: contents" },
  template: `
    <button
      class="btn btn-outline-secondary btn-sm"
      type="button"
      data-variant="quiet"
      [attr.data-adapttable-part]="props().part"
      [class]="props().className"
      (click)="props().onClick()"
    >
      {{ props().label }}
    </button>
  `,
})
export class AdaptBootstrapApprovalAction {
  /** The expansion, back or always-allow action. */
  readonly props = input.required<AgentApprovalButtonProps>();
}

/** A real list whose real list items are supplied by the binding. @public */
@Component({
  selector: "adapt-approval-list",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgTemplateOutlet],
  host: { style: "display: contents" },
  template: `
    <ul
      [attr.data-adapttable-part]="props().part"
      [attr.aria-label]="props().label"
      [class]="props().className"
      style="list-style: none; margin: 0; padding: 0"
    >
      @if (props().children; as children) {
        <ng-container [ngTemplateOutlet]="children" />
      }
    </ul>
  `,
})
export class AdaptBootstrapApprovalList {
  /** The list's name and the Chrome's row template. */
  readonly props = input.required<AgentApprovalListProps>();
}

/** Bootstrap buttons for the table, assistant and modal approval chrome. @public */
export const BOOTSTRAP_AGENT_APPROVAL_SLOTS: AgentApprovalSlots = {
  Approve: AdaptBootstrapApprovalButton,
  Reject: AdaptBootstrapApprovalButton,
  List: AdaptBootstrapApprovalList,
  Action: AdaptBootstrapApprovalAction,
};
