import type { AssistantLocaleLabels } from "../halves";

/** How this language names what became of one action. */
const RECEIPT_STATUS: Readonly<Record<string, string>> = {
  executed: "已完成",
  staged: "待保存",
  partial: "部分完成",
  rejected: "已拒绝",
  "awaiting-approval": "等待您确认",
  cancelled: "已取消",
  stale: "已过期",
  failed: "失败",
};

/** How this language names the capabilities a reader is asked to confirm. */
const CAPABILITY: Readonly<Record<string, string>> = {
  "edit.cells": "编辑单元格",
  "rows.add": "添加行",
  "rows.delete": "删除行",
  "rows.reorder": "重新排序行",
  "export.run": "导出",
};

/**
 * Simplified Chinese (`zh`): the strings the assistant and its proposals draw.
 */
export const zhAssistant: AssistantLocaleLabels = {
  proposalValueUnavailable: "无法获取",
  proposalSummary: ({ changes, rows }) => {
    const left =
      changes === 1
        ? "1 项提议的更改"
        : "{c} 项提议的更改".replace("{c}", String(changes));
    if (rows <= 1) return left;
    return `${left} ${"涉及 {r} 行".replace("{r}", String(rows))}`;
  },
  reviewAllProposals: (count) =>
    "查看全部 {c} 项更改".replace("{c}", String(count)),
  backToConversation: "返回对话",
  approveAllProposals: "全部批准",
  approveRemainingProposals: "批准其余",
  rejectAllProposals: "全部拒绝",
  rejectRemainingProposals: "拒绝其余",
  alwaysAllowProposal: "始终允许",
  proposalTally: ({ pending, approved, rejected }) =>
    "已批准 {a} · 已拒绝 {j} · 剩余 {p}"
      .replace("{a}", String(approved))
      .replace("{j}", String(rejected))
      .replace("{p}", String(pending)),
  approvalWaitingElsewhere: "有一项更改正在等待你的决定。",
  proposalChange: ({ row, column, before, after }) => {
    const field = column ? `${row} · ${column}` : row;
    if (before === undefined && after === undefined) return field;
    return `${field}: ${before ?? "—"} → ${after ?? "—"}`;
  },
  assistantTitle: "表格助手",
  assistantOpen: "询问 AI",
  assistantClose: "关闭",
  assistantSettings: "助手设置",
  assistantEmpty: "您想对这个表格做什么？",
  assistantPlaceholder: "询问关于此表格的问题…",
  assistantSend: "发送",
  assistantStop: "停止",
  assistantVoiceStart: "语音输入",
  assistantVoiceStop: "停止语音输入",
  assistantVoiceListening: "正在聆听",
  assistantVoiceMessage: "语音消息",
  assistantVoiceLanguage: "语音输入语言",
  assistantYou: "您",
  assistantSpeaker: "助手",
  assistantNewMessages: "新消息",
  assistantUnavailable: "助手未连接。",
  assistantDetached: "连接已断开，工作可能仍在进行。",
  assistantRejoin: "重新连接",
  assistantProgress: (done, total) =>
    total === undefined
      ? `已完成 ${String(done)}`
      : `${String(total)} 之 ${String(done)}`,
  assistantBackToTable: "返回表格",
  assistantDetail: "详情",
  assistantSaveInTable: "在表格中保存以保留此更改。",
  assistantUndo: "撤销",
  assistantUnresolved: (code) =>
    (
      ({
        "continuation-exhausted":
          "这需要的步骤超过单轮允许的数量。请分次提出。",
        "continuation-limit": "这需要的步骤超过单轮允许的数量。请分次提出。",
        "resume-limit": "这需要的步骤超过单轮允许的数量。请分次提出。",
        "discovery-exhausted": "助手无法确定在这里该怎么做。",
        "repeated-plan": "助手重复请求同一件事后停止。",
        "question-unanswered": "需要你的回答才能完成。",
        "approval-unavailable": "需要审批，但无处询问。",
        "interrupt-unsupported": "助手请求了此表格无法完成的操作。",
        "output-denied": "其中一部分不被允许执行。",
        "not-run": "未执行。",
      }) as Record<string, string>
    )[code],
  assistantUndoBlocked: (code) =>
    (
      ({
        "table-moved": "运行之后表格已发生变化。",
        "cannot-restore": "其中一部分无法还原。",
      }) as Record<string, string>
    )[code],
  assistantAnswerLabel: "你的回答",
  assistantAnswerPlaceholder: "输入回答",
  assistantAnswerSend: "回答",
  assistantAlwaysAllowedTitle: "不再询问",
  assistantAlwaysAllowedRevoke: (capability) =>
    `重新询问${CAPABILITY[capability] ?? capability}`,
  assistantCapabilityName: (capability) => CAPABILITY[capability],
  assistantActions: (count) =>
    count === 1 ? "1 项操作" : `${String(count)} 项操作`,
  assistantActionsTitle: "这一轮改了什么",
  assistantUndoAll: "全部撤销",
  assistantExamples: "快捷指令",
  assistantReceiptChange: ({ before, after }) => `已从 ${before} 改为 ${after}`,
  assistantReceiptProposed: ({ before, after }) =>
    `建议：从 ${before} 改为 ${after}`,
  assistantReceiptAction: ({ kind, status, cleared }) => {
    if (!kind) return undefined;
    const scope = cleared ? `${kind}-cleared` : kind;
    return (
      {
        "filter/executed": "已应用筛选",
        "filter/staged": "已准备筛选",
        "sort/executed": "已排序",
        "group/executed": "已分组",
        "pin/executed": "已固定列",
        "edit/executed": "已保存",
        "edit/staged": "编辑已准备 — 未保存",
        "edit/awaiting-approval": "编辑等待审批",
        "edit/partial": "部分编辑已保存，部分被拒绝",
        "edit/rejected": "编辑已拒绝",
        "filter-cleared/executed": "已清除筛选",
        "sort-cleared/executed": "已清除排序",
        "search/executed": "已搜索",
        "search-cleared/executed": "已清除搜索",
        "group-cleared/executed": "已清除分组",
        "pin-cleared/executed": "已取消固定列",
        "pinRow/executed": "已固定行",
        "pinRow-cleared/executed": "已取消固定行",
        "page/executed": "已切换页码",
        "aggregate/executed": "已更改汇总",
        "select/executed": "已更改选择",
        "read/executed": "已读取表格",
        "operation/executed": "已执行",
        "operation/awaiting-approval": "等待你",
        "operation/rejected": "已拒绝",
        "export/executed": "已导出",
        "add/executed": "已添加行",
        "add/awaiting-approval": "新行等待审批",
        "add/rejected": "新行已拒绝",
        "delete/executed": "已删除行",
        "delete/awaiting-approval": "删除等待审批",
        "delete/partial": "部分行已删除，部分保留",
        "delete/rejected": "删除已拒绝",
        "reorder/executed": "已移动行",
      } as Record<string, string>
    )[`${scope}/${status}`];
  },
  assistantReceiptTerms: ({ terms, direction }) => {
    const parts = (terms ?? [])
      .map((term) => {
        if (!term.column) return term.value;
        if (!term.value) return term.column;
        return `${term.column}: ${term.value}`;
      })
      .filter((part): part is string => Boolean(part));
    if (parts.length === 0) return undefined;
    const joined = parts.join(", ");
    if (!direction) return joined;
    return `${joined}, ${direction === "desc" ? "降序" : "升序"}`;
  },
  assistantConnection: (status) =>
    ({
      idle: "空闲",
      connecting: "连接中…",
      ready: "就绪",
      sending: "处理中…",
      "awaiting-approval": "等待您确认",
      "awaiting-user": "等待您确认",
      error: "错误",
      disconnected: "未连接",
    })[status] ?? "就绪",
  assistantReceiptStatus: (status) => RECEIPT_STATUS[status] ?? status,
};
