import type { AssistantLocaleLabels } from "../halves";

/** How this language names what became of one action. */
const RECEIPT_STATUS: Readonly<Record<string, string>> = {
  executed: "완료",
  staged: "저장 대기",
  partial: "일부 완료",
  rejected: "거부됨",
  "awaiting-approval": "확인 대기",
  cancelled: "취소됨",
  stale: "오래됨",
  failed: "실패",
};

/** How this language names the capabilities a reader is asked to confirm. */
const CAPABILITY: Readonly<Record<string, string>> = {
  "edit.cells": "셀 편집",
  "rows.add": "행 추가",
  "rows.delete": "행 삭제",
  "rows.reorder": "행 순서 변경",
  "export.run": "내보내기",
};

/**
 * Korean (`ko`): the strings the assistant and its proposals draw.
 */
export const koAssistant: AssistantLocaleLabels = {
  proposalValueUnavailable: "확인할 수 없음",
  proposalSummary: ({ changes, rows }) => {
    const left =
      changes === 1
        ? "제안된 변경 1건"
        : "제안된 변경 {c}건".replace("{c}", String(changes));
    if (rows <= 1) return left;
    return `${left} ${"{r}개 행에 걸쳐".replace("{r}", String(rows))}`;
  },
  reviewAllProposals: (count) =>
    "{c}건 모두 검토".replace("{c}", String(count)),
  backToConversation: "대화로 돌아가기",
  approveAllProposals: "모두 승인",
  approveRemainingProposals: "나머지 승인",
  rejectAllProposals: "모두 거부",
  rejectRemainingProposals: "나머지 거부",
  alwaysAllowProposal: "항상 허용",
  proposalTally: ({ pending, approved, rejected }) =>
    "승인 {a} · 거부 {j} · 남음 {p}"
      .replace("{a}", String(approved))
      .replace("{j}", String(rejected))
      .replace("{p}", String(pending)),
  approvalWaitingElsewhere: "결정을 기다리는 변경이 있습니다.",
  proposalChange: ({ row, column, before, after }) => {
    const field = column ? `${row} · ${column}` : row;
    if (before === undefined && after === undefined) return field;
    return `${field}: ${before ?? "—"} → ${after ?? "—"}`;
  },
  assistantTitle: "테이블 어시스턴트",
  assistantOpen: "AI에게 묻기",
  assistantClose: "닫기",
  assistantSettings: "어시스턴트 설정",
  assistantEmpty: "이 테이블로 무엇을 하시겠어요?",
  assistantPlaceholder: "이 테이블에 대해 질문…",
  assistantSend: "보내기",
  assistantStop: "중지",
  assistantVoiceStart: "받아쓰기",
  assistantVoiceStop: "받아쓰기 중지",
  assistantVoiceListening: "듣는 중",
  assistantVoiceMessage: "음성 메시지",
  assistantVoiceLanguage: "받아쓰기 언어",
  assistantYou: "나",
  assistantSpeaker: "어시스턴트",
  assistantNewMessages: "새 메시지",
  assistantUnavailable: "어시스턴트가 연결되지 않았습니다.",
  assistantDetached: "연결이 끊겼습니다. 작업이 아직 진행 중일 수 있습니다.",
  assistantRejoin: "다시 연결",
  assistantProgress: (done, total) =>
    total === undefined
      ? `${String(done)}개 완료`
      : `${String(total)}개 중 ${String(done)}개`,
  assistantBackToTable: "테이블로 돌아가기",
  assistantDetail: "세부 정보",
  assistantSaveInTable: "이 변경을 유지하려면 테이블에서 저장하세요.",
  assistantUndo: "실행 취소",
  assistantUnresolved: (code) =>
    (
      ({
        "continuation-exhausted":
          "한 번의 대화가 허용하는 단계를 넘습니다. 일부만 요청해 주세요.",
        "continuation-limit":
          "한 번의 대화가 허용하는 단계를 넘습니다. 일부만 요청해 주세요.",
        "resume-limit":
          "한 번의 대화가 허용하는 단계를 넘습니다. 일부만 요청해 주세요.",
        "discovery-exhausted":
          "여기서 그 방법을 어시스턴트가 알아내지 못했습니다.",
        "repeated-plan": "어시스턴트가 같은 요청을 두 번 하고 멈췄습니다.",
        "question-unanswered": "완료하려면 답변이 필요합니다.",
        "approval-unavailable": "승인이 필요하지만 물어볼 곳이 없습니다.",
        "interrupt-unsupported": "이 테이블이 할 수 없는 것을 요청했습니다.",
        "output-denied": "그중 일부는 실행이 허용되지 않았습니다.",
        "not-run": "실행되지 않았습니다.",
      }) as Record<string, string>
    )[code],
  assistantUndoBlocked: (code) =>
    (
      ({
        "table-moved": "실행 이후 표가 변경되었습니다.",
        "cannot-restore": "일부는 되돌릴 수 없습니다.",
      }) as Record<string, string>
    )[code],
  assistantAnswerLabel: "답변",
  assistantAnswerPlaceholder: "답변 입력",
  assistantAnswerSend: "보내기",
  assistantAlwaysAllowedTitle: "묻지 않는 작업",
  assistantAlwaysAllowedRevoke: (capability) =>
    `${CAPABILITY[capability] ?? capability} 다시 확인하기`,
  assistantCapabilityName: (capability) => CAPABILITY[capability],
  assistantActions: (count) =>
    count === 1 ? "작업 1개" : `작업 ${String(count)}개`,
  assistantActionsTitle: "이번 차례에서 바뀐 것",
  assistantUndoAll: "모두 실행 취소",
  assistantExamples: "단축 명령",
  assistantReceiptChange: ({ before, after }) =>
    `${before}에서 ${after}(으)로 변경했습니다`,
  assistantReceiptProposed: ({ before, after }) =>
    `제안됨: ${before}에서 ${after}(으)로`,
  assistantReceiptAction: ({ kind, status, cleared }) => {
    if (!kind) return undefined;
    const scope = cleared ? `${kind}-cleared` : kind;
    return (
      {
        "filter/executed": "필터 적용됨",
        "filter/staged": "필터 준비됨",
        "sort/executed": "정렬됨",
        "group/executed": "그룹화됨",
        "pin/executed": "열 고정됨",
        "edit/executed": "저장됨",
        "edit/staged": "편집 준비됨 — 저장되지 않음",
        "edit/awaiting-approval": "편집 승인 대기 중",
        "edit/partial": "일부 편집은 저장, 일부는 거부",
        "edit/rejected": "편집 거부됨",
        "filter-cleared/executed": "필터를 해제했습니다",
        "sort-cleared/executed": "정렬을 해제했습니다",
        "search/executed": "검색했습니다",
        "search-cleared/executed": "검색을 지웠습니다",
        "group-cleared/executed": "그룹화를 해제했습니다",
        "pin-cleared/executed": "열 고정을 해제했습니다",
        "pinRow/executed": "행을 고정했습니다",
        "pinRow-cleared/executed": "행 고정을 해제했습니다",
        "page/executed": "페이지를 변경했습니다",
        "aggregate/executed": "합계를 변경했습니다",
        "select/executed": "선택을 변경했습니다",
        "read/executed": "테이블을 읽었습니다",
        "operation/executed": "실행했습니다",
        "operation/awaiting-approval": "대기 중입니다",
        "operation/rejected": "거부되었습니다",
        "export/executed": "내보냈습니다",
        "add/executed": "행을 추가했습니다",
        "add/awaiting-approval": "새 행이 승인 대기 중입니다",
        "add/rejected": "새 행이 거부되었습니다",
        "delete/executed": "행을 삭제했습니다",
        "delete/awaiting-approval": "삭제가 승인 대기 중입니다",
        "delete/partial": "일부 행은 삭제하고 일부는 유지했습니다",
        "delete/rejected": "삭제가 거부되었습니다",
        "reorder/executed": "행을 이동했습니다",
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
    return `${joined}, ${direction === "desc" ? "내림차순" : "오름차순"}`;
  },
  assistantConnection: (status) =>
    ({
      idle: "대기",
      connecting: "연결 중…",
      ready: "준비됨",
      sending: "처리 중…",
      "awaiting-approval": "확인 대기",
      "awaiting-user": "확인 대기",
      error: "오류",
      disconnected: "연결 안 됨",
    })[status] ?? "준비됨",
  assistantReceiptStatus: (status) => RECEIPT_STATUS[status] ?? status,
};
