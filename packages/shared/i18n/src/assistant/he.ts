import type { AssistantLocaleLabels } from "../halves";

/** How this language names what became of one action. */
const RECEIPT_STATUS: Readonly<Record<string, string>> = {
  executed: "בוצע",
  staged: "מוכן לשמירה",
  partial: "בוצע חלקית",
  rejected: "נדחה",
  "awaiting-approval": "ממתין לך",
  cancelled: "בוטל",
  stale: "לא עדכני",
  failed: "נכשל",
};

/** How this language names the capabilities a reader is asked to confirm. */
const CAPABILITY: Readonly<Record<string, string>> = {
  "edit.cells": "עריכת תאים",
  "rows.add": "הוספת שורות",
  "rows.delete": "מחיקת שורות",
  "rows.reorder": "סידור שורות מחדש",
  "export.run": "ייצוא",
};

/**
 * Hebrew (`he`): the strings the assistant and its proposals draw.
 */
export const heAssistant: AssistantLocaleLabels = {
  proposalValueUnavailable: "לא זמין",
  proposalSummary: ({ changes, rows }) => {
    const left =
      changes === 1
        ? "שינוי מוצע אחד"
        : "{c} שינויים מוצעים".replace("{c}", String(changes));
    if (rows <= 1) return left;
    return `${left} ${"ב-{r} שורות".replace("{r}", String(rows))}`;
  },
  reviewAllProposals: (count) =>
    "סקירת כל {c} השינויים".replace("{c}", String(count)),
  backToConversation: "חזרה לשיחה",
  approveAllProposals: "אישור הכול",
  approveRemainingProposals: "אישור השאר",
  rejectAllProposals: "דחיית הכול",
  rejectRemainingProposals: "דחיית השאר",
  alwaysAllowProposal: "לאפשר תמיד",
  proposalTally: ({ pending, approved, rejected }) =>
    "{a} אושרו · {j} נדחו · {p} נותרו"
      .replace("{a}", String(approved))
      .replace("{j}", String(rejected))
      .replace("{p}", String(pending)),
  approvalWaitingElsewhere: "שינוי ממתין להחלטתך.",
  proposalChange: ({ row, column, before, after }) => {
    const field = column ? `${row} · ${column}` : row;
    if (before === undefined && after === undefined) return field;
    return `${field}: ${before ?? "—"} ← ${after ?? "—"}`;
  },
  assistantTitle: "עוזר הטבלה",
  assistantOpen: "שאל את ה-AI",
  assistantClose: "סגירה",
  assistantSettings: "הגדרות העוזר",
  assistantEmpty: "מה תרצה לעשות עם הטבלה הזאת?",
  assistantPlaceholder: "שאל על הטבלה הזאת…",
  assistantSend: "שליחה",
  assistantStop: "עצירה",
  assistantVoiceStart: "הכתבה",
  assistantVoiceStop: "עצירת ההכתבה",
  assistantVoiceListening: "מקשיב",
  assistantVoiceMessage: "הודעה קולית",
  assistantVoiceLanguage: "שפת ההכתבה",
  assistantYou: "אתה",
  assistantSpeaker: "עוזר",
  assistantNewMessages: "הודעות חדשות",
  assistantUnavailable: "העוזר אינו מחובר.",
  assistantDetached: "החיבור נותק. ייתכן שהעבודה עדיין רצה.",
  assistantRejoin: "התחברות מחדש",
  assistantProgress: (done, total) =>
    total === undefined
      ? `${String(done)} הושלמו`
      : `${String(done)} מתוך ${String(total)}`,
  assistantBackToTable: "חזרה לטבלה",
  assistantDetail: "פרטים",
  assistantSaveInTable: "שמור בטבלה כדי לשמר את השינוי.",
  assistantUndo: "ביטול",
  assistantUnresolved: (code) =>
    (
      ({
        "continuation-exhausted":
          "זה דורש יותר שלבים ממה שתור אחד מאפשר. בקשו חלק ממנו.",
        "continuation-limit":
          "זה דורש יותר שלבים ממה שתור אחד מאפשר. בקשו חלק ממנו.",
        "resume-limit": "זה דורש יותר שלבים ממה שתור אחד מאפשר. בקשו חלק ממנו.",
        "discovery-exhausted": "העוזר לא הצליח להבין איך לעשות זאת כאן.",
        "repeated-plan": "העוזר ביקש את אותו דבר פעמיים ועצר.",
        "question-unanswered": "נדרשת תשובה שלכם כדי לסיים.",
        "approval-unavailable": "נדרש אישור, ואין את מי לשאול.",
        "interrupt-unsupported": "העוזר ביקש משהו שהטבלה הזו לא יכולה לעשות.",
        "output-denied": "חלק מזה לא הורשה לרוץ.",
        "not-run": "זה לא רץ.",
      }) as Record<string, string>
    )[code],
  assistantUndoBlocked: (code) =>
    (
      ({
        "table-moved": "הטבלה השתנתה מאז שזה רץ.",
        "cannot-restore": "חלק מזה לא ניתן להשבה.",
      }) as Record<string, string>
    )[code],
  assistantAnswerLabel: "התשובה שלך",
  assistantAnswerPlaceholder: "הקלידו תשובה",
  assistantAnswerSend: "שליחה",
  assistantAlwaysAllowedTitle: "לא נשאל על",
  assistantAlwaysAllowedRevoke: (capability) =>
    `לשאול שוב על ${CAPABILITY[capability] ?? capability}`,
  assistantCapabilityName: (capability) => CAPABILITY[capability],
  assistantActions: (count) =>
    count === 1 ? "פעולה אחת" : `${String(count)} פעולות`,
  assistantActionsTitle: "מה התור הזה שינה",
  assistantUndoAll: "בטל הכול",
  assistantExamples: "קיצורי דרך",
  assistantReceiptChange: ({ before, after }) => `שונה מ-${before} ל-${after}`,
  assistantReceiptProposed: ({ before, after }) =>
    `הוצע: מ-${before} ל-${after}`,
  assistantReceiptAction: ({ kind, status, cleared }) => {
    if (!kind) return undefined;
    const scope = cleared ? `${kind}-cleared` : kind;
    return (
      {
        "filter/executed": "הסינון הוחל",
        "filter/staged": "הסינון הוכן",
        "sort/executed": "מוין",
        "group/executed": "קובץ",
        "pin/executed": "העמודה ננעצה",
        "edit/executed": "נשמר",
        "edit/staged": "העריכה הוכנה — לא נשמרה",
        "edit/awaiting-approval": "העריכה ממתינה לאישור",
        "edit/partial": "חלק מהעריכות נשמרו וחלק נדחו",
        "edit/rejected": "העריכה נדחתה",
        "filter-cleared/executed": "הסינון נוקה",
        "sort-cleared/executed": "המיון בוטל",
        "search/executed": "בוצע חיפוש",
        "search-cleared/executed": "החיפוש נוקה",
        "group-cleared/executed": "הקיבוץ בוטל",
        "pin-cleared/executed": "הצמדת העמודה בוטלה",
        "pinRow/executed": "השורה הוצמדה",
        "pinRow-cleared/executed": "הצמדת השורה בוטלה",
        "page/executed": "העמוד הוחלף",
        "aggregate/executed": "הסיכומים שונו",
        "select/executed": "הבחירה שונתה",
        "read/executed": "הטבלה נקראה",
        "operation/executed": "בוצע",
        "operation/awaiting-approval": "ממתין לך",
        "operation/rejected": "נדחה",
        "export/executed": "יוצא",
        "add/executed": "שורה נוספה",
        "add/awaiting-approval": "שורה חדשה ממתינה לאישור",
        "add/rejected": "השורה החדשה נדחתה",
        "delete/executed": "שורות נמחקו",
        "delete/awaiting-approval": "המחיקה ממתינה לאישור",
        "delete/partial": "חלק מהשורות נמחקו, חלק נשמרו",
        "delete/rejected": "המחיקה נדחתה",
        "reorder/executed": "שורות הוזזו",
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
    return `${joined}, ${direction === "desc" ? "בסדר יורד" : "בסדר עולה"}`;
  },
  assistantConnection: (status) =>
    ({
      idle: "ממתין",
      connecting: "מתחבר…",
      ready: "מוכן",
      sending: "עובד…",
      "awaiting-approval": "ממתין לך",
      "awaiting-user": "ממתין לך",
      error: "שגיאה",
      disconnected: "לא מחובר",
    })[status] ?? "מוכן",
  assistantReceiptStatus: (status) => RECEIPT_STATUS[status] ?? status,
};
