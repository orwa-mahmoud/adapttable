import type { AssistantLocaleLabels } from "../halves";

/** How this language names what became of one action. */
const RECEIPT_STATUS: Readonly<Record<string, string>> = {
  executed: "provedeno",
  staged: "připraveno",
  partial: "provedeno částečně",
  rejected: "odmítnuto",
  "awaiting-approval": "čeká na schválení",
  cancelled: "zrušeno",
  stale: "zastaralé",
  failed: "neúspěch",
};

/** How this language names the capabilities a reader is asked to confirm. */
const CAPABILITY: Readonly<Record<string, string>> = {
  "edit.cells": "upravit buňky",
  "rows.add": "přidat řádky",
  "rows.delete": "smazat řádky",
  "rows.reorder": "změnit pořadí řádků",
  "export.run": "exportovat",
};

/**
 * Czech (`cs`): the strings the assistant and its proposals draw.
 */
export const csAssistant: AssistantLocaleLabels = {
  proposalValueUnavailable: "Nedostupné",
  proposalSummary: ({ changes, rows }) => {
    const left =
      changes === 1
        ? "1 navržená změna"
        : "{c} navržených změn".replace("{c}", String(changes));
    if (rows <= 1) return left;
    return `${left} ${"v {r} řádcích".replace("{r}", String(rows))}`;
  },
  reviewAllProposals: (count) =>
    "Zkontrolovat {c} změn".replace("{c}", String(count)),
  backToConversation: "Zpět k rozhovoru",
  approveAllProposals: "Schválit vše",
  approveRemainingProposals: "Schválit zbývající",
  rejectAllProposals: "Odmítnout vše",
  rejectRemainingProposals: "Odmítnout zbývající",
  alwaysAllowProposal: "Vždy povolit",
  proposalTally: ({ pending, approved, rejected }) =>
    "{a} schváleno · {j} odmítnuto · {p} čeká"
      .replace("{a}", String(approved))
      .replace("{j}", String(rejected))
      .replace("{p}", String(pending)),
  approvalWaitingElsewhere: "Změna čeká na vaše rozhodnutí.",
  proposalChange: ({ row, column, before, after }) => {
    const field = column ? `${row} · ${column}` : row;
    if (before === undefined && after === undefined) return field;
    return `${field}: ${before ?? "—"} → ${after ?? "—"}`;
  },
  assistantTitle: "Asistent tabulky",
  assistantOpen: "Zeptat se AI",
  assistantClose: "Zavřít",
  assistantSettings: "Nastavení asistenta",
  assistantEmpty: "Co chcete s touto tabulkou udělat?",
  assistantPlaceholder: "Zeptejte se na tuto tabulku…",
  assistantSend: "Odeslat",
  assistantStop: "Zastavit",
  assistantVoiceStart: "Diktovat",
  assistantVoiceStop: "Zastavit diktování",
  assistantVoiceListening: "Poslouchám",
  assistantVoiceMessage: "Hlasová zpráva",
  assistantVoiceLanguage: "Jazyk diktování",
  assistantYou: "Vy",
  assistantSpeaker: "Asistent",
  assistantNewMessages: "Nové zprávy",
  assistantUnavailable: "Asistent není připojen.",
  assistantDetached: "Spojení bylo přerušeno. Práce může stále probíhat.",
  assistantRejoin: "Obnovit",
  assistantProgress: (done, total) =>
    total === undefined
      ? `${String(done)} provedeno`
      : `${String(done)} z ${String(total)}`,
  assistantBackToTable: "Zpět k tabulce",
  assistantDetail: "Podrobnosti",
  assistantSaveInTable: "Uložte v tabulce, abyste tuto změnu zachovali.",
  assistantUndo: "Zpět",
  assistantUnresolved: (code) =>
    (
      ({
        "continuation-exhausted":
          "To vyžaduje více kroků, než dovoluje jeden cyklus. Požádejte o část.",
        "continuation-limit":
          "To vyžaduje více kroků, než dovoluje jeden cyklus. Požádejte o část.",
        "resume-limit":
          "To vyžaduje více kroků, než dovoluje jeden cyklus. Požádejte o část.",
        "discovery-exhausted": "Asistent nevěděl, jak to tady udělat.",
        "repeated-plan": "Asistent požádal o totéž dvakrát a zastavil se.",
        "question-unanswered": "K dokončení je potřeba vaše odpověď.",
        "approval-unavailable":
          "To vyžaduje schválení a není kde o něj požádat.",
        "interrupt-unsupported":
          "Asistent požádal o něco, co tato tabulka neumí.",
        "output-denied": "Část toho nebyla provedena.",
        "not-run": "Toto nebylo spuštěno.",
      }) as Record<string, string>
    )[code],
  assistantUndoBlocked: (code) =>
    (
      ({
        "table-moved": "Tabulka se od té doby změnila.",
        "cannot-restore": "Část toho nelze vrátit zpět.",
      }) as Record<string, string>
    )[code],
  assistantAnswerLabel: "Vaše odpověď",
  assistantAnswerPlaceholder: "Napište odpověď",
  assistantAnswerSend: "Odpovědět",
  assistantAlwaysAllowedTitle: "Už se neptat na",
  assistantAlwaysAllowedRevoke: (capability) =>
    `Znovu se ptát na ${CAPABILITY[capability] ?? capability}`,
  assistantCapabilityName: (capability) => CAPABILITY[capability],
  assistantActions: (count) =>
    count === 1 ? "1 akce" : `${String(count)} akcí`,
  assistantActionsTitle: "Co se v tomto kole změnilo",
  assistantUndoAll: "Vrátit vše zpět",
  assistantExamples: "Zkratky",
  assistantReceiptChange: ({ before, after }) =>
    `Změněno z ${before} na ${after}`,
  assistantReceiptProposed: ({ before, after }) =>
    `Navrženo: z ${before} na ${after}`,
  assistantReceiptAction: ({ kind, status, cleared }) => {
    if (!kind) return undefined;
    const scope = cleared ? `${kind}-cleared` : kind;
    return (
      {
        "filter/executed": "Filtr použit",
        "filter/staged": "Filtr připraven",
        "sort/executed": "Seřazeno",
        "group/executed": "Seskupeno",
        "pin/executed": "Sloupec připnut",
        "edit/executed": "Uloženo",
        "edit/staged": "Úprava připravena — bez uložení",
        "edit/awaiting-approval": "Úprava čeká na schválení",
        "edit/partial": "Část úprav byla uložena a část odmítnuta",
        "edit/rejected": "Úprava odmítnuta",
        "filter-cleared/executed": "Filtry vymazány",
        "sort-cleared/executed": "Řazení odstraněno",
        "search/executed": "Hledání použito",
        "search-cleared/executed": "Hledání vymazáno",
        "group-cleared/executed": "Seskupení odstraněno",
        "pin-cleared/executed": "Sloupec odepnut",
        "pinRow/executed": "Řádek připnut",
        "pinRow-cleared/executed": "Řádek odepnut",
        "page/executed": "Stránka změněna",
        "aggregate/executed": "Součty změněny",
        "select/executed": "Výběr změněn",
        "read/executed": "Tabulka byla zkontrolována",
        "operation/executed": "Provedeno",
        "operation/awaiting-approval": "Čeká na vás",
        "operation/rejected": "Odmítnuto",
        "export/executed": "Exportováno",
        "add/executed": "Řádek přidán",
        "add/awaiting-approval": "Nový řádek čeká na schválení",
        "add/rejected": "Nový řádek odmítnut",
        "delete/executed": "Řádky smazány",
        "delete/awaiting-approval": "Smazání čeká na schválení",
        "delete/partial": "Část řádků byla smazána a část ponechána",
        "delete/rejected": "Smazání odmítnuto",
        "reorder/executed": "Řádky přesunuty",
      } as Record<string, string>
    )[`${scope}/${status}`];
  },
  assistantReceiptTerms: ({ kind, terms, direction }) => {
    const parts = (terms ?? [])
      .map((term) => {
        if (!term.column) return term.value;
        if (!term.value) return term.column;
        return kind === "edit"
          ? `${term.column} nastaveno na ${term.value}`
          : `${term.column}: ${term.value}`;
      })
      .filter((part): part is string => Boolean(part));
    if (parts.length === 0) return undefined;
    const joined = parts.join(", ");
    if (!direction) return joined;
    return `${joined}, ${direction === "desc" ? "sestupně" : "vzestupně"}`;
  },
  assistantConnection: (status) =>
    ({
      idle: "Nečinný",
      connecting: "Připojuji…",
      ready: "Připraveno",
      sending: "Pracuji…",
      "awaiting-approval": "Čeká na schválení",
      "awaiting-user": "Čeká na vás",
      error: "Chyba",
      disconnected: "Bez připojení",
    })[status] ?? "Připraveno",
  assistantReceiptStatus: (status) => RECEIPT_STATUS[status] ?? status,
};
