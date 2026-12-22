import type { AssistantLocaleLabels } from "../halves";

/** How this language names what became of one action. */
const RECEIPT_STATUS: Readonly<Record<string, string>> = {
  executed: "हो गया",
  staged: "तैयार",
  partial: "आंशिक रूप से पूर्ण",
  rejected: "अस्वीकृत",
  "awaiting-approval": "आपकी प्रतीक्षा",
  cancelled: "रद्द",
  stale: "पुराना",
  failed: "विफल",
};

/** How this language names the capabilities a reader is asked to confirm. */
const CAPABILITY: Readonly<Record<string, string>> = {
  "edit.cells": "सेल संपादित करना",
  "rows.add": "पंक्तियाँ जोड़ना",
  "rows.delete": "पंक्तियाँ हटाना",
  "rows.reorder": "पंक्तियाँ पुनः क्रमित करना",
  "export.run": "निर्यात करना",
};

/**
 * Hindi (`hi`): the strings the assistant and its proposals draw.
 */
export const hiAssistant: AssistantLocaleLabels = {
  proposalValueUnavailable: "अनुपलब्ध",
  proposalSummary: ({ changes, rows }) => {
    const left =
      changes === 1
        ? "1 प्रस्तावित बदलाव"
        : "{c} प्रस्तावित बदलाव".replace("{c}", String(changes));
    if (rows <= 1) return left;
    return `${left} ${"{r} पंक्तियों में".replace("{r}", String(rows))}`;
  },
  reviewAllProposals: (count) =>
    "सभी {c} बदलाव देखें".replace("{c}", String(count)),
  backToConversation: "बातचीत पर लौटें",
  approveAllProposals: "सभी स्वीकारें",
  approveRemainingProposals: "शेष स्वीकारें",
  rejectAllProposals: "सभी अस्वीकारें",
  rejectRemainingProposals: "शेष अस्वीकारें",
  alwaysAllowProposal: "हमेशा अनुमति दें",
  proposalTally: ({ pending, approved, rejected }) =>
    "{a} स्वीकृत · {j} अस्वीकृत · {p} शेष"
      .replace("{a}", String(approved))
      .replace("{j}", String(rejected))
      .replace("{p}", String(pending)),
  approvalWaitingElsewhere: "एक बदलाव आपके निर्णय की प्रतीक्षा में है।",
  proposalChange: ({ row, column, before, after }) => {
    const field = column ? `${row} · ${column}` : row;
    if (before === undefined && after === undefined) return field;
    return `${field}: ${before ?? "—"} → ${after ?? "—"}`;
  },
  assistantTitle: "टेबल सहायक",
  assistantOpen: "AI से पूछें",
  assistantClose: "बंद करें",
  assistantSettings: "सहायक सेटिंग्स",
  assistantEmpty: "आप इस टेबल के साथ क्या करना चाहेंगे?",
  assistantPlaceholder: "इस टेबल के बारे में पूछें…",
  assistantSend: "भेजें",
  assistantStop: "रोकें",
  assistantVoiceStart: "बोलकर लिखें",
  assistantVoiceStop: "बोलना रोकें",
  assistantVoiceListening: "सुन रहे हैं",
  assistantVoiceMessage: "वॉइस संदेश",
  assistantVoiceLanguage: "बोलने की भाषा",
  assistantYou: "आप",
  assistantSpeaker: "सहायक",
  assistantNewMessages: "नए संदेश",
  assistantUnavailable: "सहायक जुड़ा नहीं है।",
  assistantDetached: "कनेक्शन टूट गया। काम अब भी चल रहा हो सकता है।",
  assistantRejoin: "फिर जुड़ें",
  assistantProgress: (done, total) =>
    total === undefined
      ? `${String(done)} पूर्ण`
      : `${String(total)} में से ${String(done)}`,
  assistantBackToTable: "टेबल पर वापस",
  assistantDetail: "विवरण",
  assistantSaveInTable: "यह बदलाव रखने के लिए टेबल में सहेजें।",
  assistantUndo: "पूर्ववत करें",
  assistantUnresolved: (code) =>
    (
      ({
        "continuation-exhausted":
          "इसमें एक बार में अनुमत से अधिक चरण लगते हैं। इसका एक हिस्सा माँगें।",
        "continuation-limit":
          "इसमें एक बार में अनुमत से अधिक चरण लगते हैं। इसका एक हिस्सा माँगें।",
        "resume-limit":
          "इसमें एक बार में अनुमत से अधिक चरण लगते हैं। इसका एक हिस्सा माँगें।",
        "discovery-exhausted": "सहायक यह नहीं समझ पाया कि यहाँ यह कैसे करें।",
        "repeated-plan": "सहायक ने वही चीज़ दो बार माँगी और रुक गया।",
        "question-unanswered": "पूरा होने के लिए आपका उत्तर चाहिए।",
        "approval-unavailable":
          "इसके लिए अनुमोदन चाहिए, और पूछने की कोई जगह नहीं।",
        "interrupt-unsupported": "सहायक ने वह माँगा जो यह तालिका नहीं कर सकती।",
        "output-denied": "इसका कुछ हिस्सा चलने नहीं दिया गया।",
        "not-run": "यह नहीं चला।",
      }) as Record<string, string>
    )[code],
  assistantUndoBlocked: (code) =>
    (
      ({
        "table-moved": "यह चलने के बाद तालिका बदल गई है.",
        "cannot-restore": "इसका कुछ हिस्सा वापस नहीं किया जा सकता.",
      }) as Record<string, string>
    )[code],
  assistantAnswerLabel: "आपका उत्तर",
  assistantAnswerPlaceholder: "उत्तर लिखें",
  assistantAnswerSend: "उत्तर दें",
  assistantAlwaysAllowedTitle: "इनके बारे में नहीं पूछा जाता",
  assistantAlwaysAllowedRevoke: (capability) =>
    `${CAPABILITY[capability] ?? capability} के बारे में फिर पूछें`,
  assistantCapabilityName: (capability) => CAPABILITY[capability],
  assistantActions: (count) =>
    count === 1 ? "1 क्रिया" : `${String(count)} क्रियाएँ`,
  assistantActionsTitle: "इस बारी ने क्या बदला",
  assistantUndoAll: "सब पहले जैसा करें",
  assistantExamples: "शॉर्टकट",
  assistantReceiptChange: ({ before, after }) =>
    `${before} से ${after} किया गया`,
  assistantReceiptProposed: ({ before, after }) =>
    `प्रस्तावित: ${before} से ${after}`,
  assistantReceiptAction: ({ kind, status, cleared }) => {
    if (!kind) return undefined;
    const scope = cleared ? `${kind}-cleared` : kind;
    return (
      {
        "filter/executed": "फ़िल्टर लागू किया गया",
        "filter/staged": "फ़िल्टर तैयार किया गया",
        "sort/executed": "क्रमबद्ध किया गया",
        "group/executed": "समूहीकृत किया गया",
        "pin/executed": "कॉलम पिन किया गया",
        "edit/executed": "सहेजा गया",
        "edit/staged": "संपादन तैयार — सहेजा नहीं गया",
        "edit/awaiting-approval": "संपादन अनुमोदन की प्रतीक्षा में",
        "edit/partial": "कुछ संपादन सहेजे गए, कुछ अस्वीकृत",
        "edit/rejected": "संपादन अस्वीकृत",
        "filter-cleared/executed": "फ़िल्टर हटाए गए",
        "sort-cleared/executed": "क्रम हटाया गया",
        "search/executed": "खोज लागू",
        "search-cleared/executed": "खोज साफ़ की गई",
        "group-cleared/executed": "समूहन हटाया गया",
        "pin-cleared/executed": "स्तंभ अनपिन किया गया",
        "pinRow/executed": "पंक्ति पिन की गई",
        "pinRow-cleared/executed": "पंक्ति अनपिन की गई",
        "page/executed": "पृष्ठ बदला",
        "aggregate/executed": "योग बदले",
        "select/executed": "चयन बदला",
        "read/executed": "तालिका पढ़ी गई",
        "operation/executed": "चलाया गया",
        "operation/awaiting-approval": "आपकी प्रतीक्षा में",
        "operation/rejected": "अस्वीकृत",
        "export/executed": "निर्यात किया गया",
        "add/executed": "पंक्ति जोड़ी गई",
        "add/awaiting-approval": "नई पंक्ति अनुमोदन की प्रतीक्षा में",
        "add/rejected": "नई पंक्ति अस्वीकृत",
        "delete/executed": "पंक्तियाँ हटाई गईं",
        "delete/awaiting-approval": "हटाना अनुमोदन की प्रतीक्षा में",
        "delete/partial": "कुछ पंक्तियाँ हटाई गईं, कुछ रखी गईं",
        "delete/rejected": "हटाना अस्वीकृत",
        "reorder/executed": "पंक्तियाँ स्थानांतरित",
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
    return `${joined}, ${direction === "desc" ? "अवरोही" : "आरोही"}`;
  },
  assistantConnection: (status) =>
    ({
      idle: "निष्क्रिय",
      connecting: "जुड़ रहा है…",
      ready: "तैयार",
      sending: "काम जारी…",
      "awaiting-approval": "आपकी प्रतीक्षा",
      "awaiting-user": "आपकी प्रतीक्षा",
      error: "त्रुटि",
      disconnected: "जुड़ा नहीं",
    })[status] ?? "तैयार",
  assistantReceiptStatus: (status) => RECEIPT_STATUS[status] ?? status,
};
