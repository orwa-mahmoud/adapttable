import type { AssistantLocaleLabels } from "../halves";

/** How this language names what became of one action. */
const RECEIPT_STATUS: Readonly<Record<string, string>> = {
  executed: "ہو گیا",
  staged: "تیار",
  partial: "جزوی طور پر مکمل",
  rejected: "مسترد",
  "awaiting-approval": "آپ کا منتظر",
  cancelled: "منسوخ",
  stale: "پرانا",
  failed: "ناکام",
};

/** How this language names the capabilities a reader is asked to confirm. */
const CAPABILITY: Readonly<Record<string, string>> = {
  "edit.cells": "خانوں کی ترمیم",
  "rows.add": "قطاریں شامل کرنا",
  "rows.delete": "قطاریں حذف کرنا",
  "rows.reorder": "قطاروں کی ترتیب بدلنا",
  "export.run": "برآمد کرنا",
};

/**
 * Urdu (`ur`): the strings the assistant and its proposals draw.
 */
export const urAssistant: AssistantLocaleLabels = {
  proposalValueUnavailable: "دستیاب نہیں",
  proposalSummary: ({ changes, rows }) => {
    const left =
      changes === 1
        ? "1 تجویز کردہ تبدیلی"
        : "{c} تجویز کردہ تبدیلیاں".replace("{c}", String(changes));
    if (rows <= 1) return left;
    return `${left} ${"{r} قطاروں میں".replace("{r}", String(rows))}`;
  },
  reviewAllProposals: (count) =>
    "تمام {c} تبدیلیاں دیکھیں".replace("{c}", String(count)),
  backToConversation: "گفتگو پر واپس",
  approveAllProposals: "سب منظور کریں",
  approveRemainingProposals: "باقی منظور کریں",
  rejectAllProposals: "سب مسترد کریں",
  rejectRemainingProposals: "باقی مسترد کریں",
  alwaysAllowProposal: "ہمیشہ اجازت دیں",
  proposalTally: ({ pending, approved, rejected }) =>
    "{a} منظور · {j} مسترد · {p} باقی"
      .replace("{a}", String(approved))
      .replace("{j}", String(rejected))
      .replace("{p}", String(pending)),
  approvalWaitingElsewhere: "ایک تبدیلی آپ کے فیصلے کی منتظر ہے۔",
  proposalChange: ({ row, column, before, after }) => {
    const field = column ? `${row} · ${column}` : row;
    if (before === undefined && after === undefined) return field;
    return `${field}: ${before ?? "—"} ← ${after ?? "—"}`;
  },
  assistantTitle: "ٹیبل معاون",
  assistantOpen: "اے آئی سے پوچھیں",
  assistantClose: "بند کریں",
  assistantSettings: "معاون کی ترتیبات",
  assistantEmpty: "آپ اس ٹیبل کے ساتھ کیا کرنا چاہتے ہیں؟",
  assistantPlaceholder: "اس ٹیبل کے بارے میں پوچھیں…",
  assistantSend: "بھیجیں",
  assistantStop: "روکیں",
  assistantVoiceStart: "بول کر لکھیں",
  assistantVoiceStop: "بولنا روکیں",
  assistantVoiceListening: "سن رہے ہیں",
  assistantVoiceMessage: "صوتی پیغام",
  assistantVoiceLanguage: "بولنے کی زبان",
  assistantYou: "آپ",
  assistantSpeaker: "معاون",
  assistantNewMessages: "نئے پیغامات",
  assistantUnavailable: "معاون منسلک نہیں ہے۔",
  assistantDetached: "کنکشن منقطع ہو گیا۔ کام اب بھی جاری ہو سکتا ہے۔",
  assistantRejoin: "دوبارہ جُڑیں",
  assistantProgress: (done, total) =>
    total === undefined
      ? `${String(done)} مکمل`
      : `${String(total)} میں سے ${String(done)}`,
  assistantBackToTable: "ٹیبل پر واپس",
  assistantDetail: "تفصیلات",
  assistantSaveInTable: "یہ تبدیلی رکھنے کے لیے ٹیبل میں محفوظ کریں۔",
  assistantUndo: "واپس کریں",
  assistantUnresolved: (code) =>
    (
      ({
        "continuation-exhausted":
          "یہ ایک باری کی اجازت سے زیادہ مراحل مانگتا ہے۔ اس کا ایک حصہ طلب کریں۔",
        "continuation-limit":
          "یہ ایک باری کی اجازت سے زیادہ مراحل مانگتا ہے۔ اس کا ایک حصہ طلب کریں۔",
        "resume-limit":
          "یہ ایک باری کی اجازت سے زیادہ مراحل مانگتا ہے۔ اس کا ایک حصہ طلب کریں۔",
        "discovery-exhausted": "معاون سمجھ نہ سکا کہ یہ یہاں کیسے کیا جائے۔",
        "repeated-plan": "معاون نے ایک ہی چیز دو بار مانگی اور رک گیا۔",
        "question-unanswered": "مکمل ہونے کے لیے آپ کا جواب درکار ہے۔",
        "approval-unavailable": "منظوری درکار ہے، اور پوچھنے کی کوئی جگہ نہیں۔",
        "interrupt-unsupported": "معاون نے وہ مانگا جو یہ ٹیبل نہیں کر سکتا۔",
        "output-denied": "اس کے کچھ حصے کو چلنے کی اجازت نہ تھی۔",
        "not-run": "یہ نہیں چلا۔",
      }) as Record<string, string>
    )[code],
  assistantUndoBlocked: (code) =>
    (
      ({
        "table-moved": "یہ چلنے کے بعد جدول بدل چکا ہے۔",
        "cannot-restore": "اس کا کچھ حصہ واپس نہیں کیا جا سکتا۔",
      }) as Record<string, string>
    )[code],
  assistantAnswerLabel: "آپ کا جواب",
  assistantAnswerPlaceholder: "جواب لکھیں",
  assistantAnswerSend: "جواب",
  assistantAlwaysAllowedTitle: "ان کے بارے میں نہیں پوچھا جاتا",
  assistantAlwaysAllowedRevoke: (capability) =>
    `${CAPABILITY[capability] ?? capability} کے بارے میں دوبارہ پوچھیں`,
  assistantCapabilityName: (capability) => CAPABILITY[capability],
  assistantActions: (count) =>
    count === 1 ? "1 عمل" : `${String(count)} اعمال`,
  assistantActionsTitle: "اس باری میں کیا بدلا",
  assistantUndoAll: "سب واپس کریں",
  assistantExamples: "شارٹ کٹس",
  assistantReceiptChange: ({ before, after }) =>
    `${before} سے ${after} کر دیا گیا`,
  assistantReceiptProposed: ({ before, after }) =>
    `تجویز: ${before} سے ${after}`,
  assistantReceiptAction: ({ kind, status, cleared }) => {
    if (!kind) return undefined;
    const scope = cleared ? `${kind}-cleared` : kind;
    return (
      {
        "filter/executed": "فلٹر لاگو ہو گیا",
        "filter/staged": "فلٹر تیار ہے",
        "sort/executed": "ترتیب دے دیا گیا",
        "group/executed": "گروپ بندی ہو گئی",
        "pin/executed": "کالم پن ہو گیا",
        "edit/executed": "محفوظ ہو گیا",
        "edit/staged": "ترمیم تیار — محفوظ نہیں",
        "edit/awaiting-approval": "ترمیم منظوری کی منتظر",
        "edit/partial": "کچھ ترامیم محفوظ، کچھ مسترد",
        "edit/rejected": "ترمیم مسترد",
        "filter-cleared/executed": "فلٹر ہٹا دیے گئے",
        "sort-cleared/executed": "ترتیب ہٹا دی گئی",
        "search/executed": "تلاش کی گئی",
        "search-cleared/executed": "تلاش صاف کر دی گئی",
        "group-cleared/executed": "گروپ بندی ہٹا دی گئی",
        "pin-cleared/executed": "کالم کی پن ہٹا دی گئی",
        "pinRow/executed": "قطار پن ہو گئی",
        "pinRow-cleared/executed": "قطار کی پن ہٹا دی گئی",
        "page/executed": "صفحہ تبدیل ہوا",
        "aggregate/executed": "میزان تبدیل ہوئے",
        "select/executed": "انتخاب تبدیل ہوا",
        "read/executed": "ٹیبل پڑھا گیا",
        "operation/executed": "چل گیا",
        "operation/awaiting-approval": "آپ کا منتظر",
        "operation/rejected": "مسترد",
        "export/executed": "برآمد ہو گیا",
        "add/executed": "قطار شامل کی گئی",
        "add/awaiting-approval": "نئی قطار منظوری کی منتظر",
        "add/rejected": "نئی قطار مسترد",
        "delete/executed": "قطاریں حذف ہو گئیں",
        "delete/awaiting-approval": "حذف منظوری کا منتظر",
        "delete/partial": "کچھ قطاریں حذف، کچھ رکھی گئیں",
        "delete/rejected": "حذف مسترد",
        "reorder/executed": "قطاریں منتقل ہوئیں",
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
    return `${joined}, ${direction === "desc" ? "نزولی" : "صعودی"}`;
  },
  assistantConnection: (status) =>
    ({
      idle: "فارغ",
      connecting: "منسلک ہو رہا ہے…",
      ready: "تیار",
      sending: "کام جاری…",
      "awaiting-approval": "آپ کا منتظر",
      "awaiting-user": "آپ کا منتظر",
      error: "خرابی",
      disconnected: "منسلک نہیں",
    })[status] ?? "تیار",
  assistantReceiptStatus: (status) => RECEIPT_STATUS[status] ?? status,
};
