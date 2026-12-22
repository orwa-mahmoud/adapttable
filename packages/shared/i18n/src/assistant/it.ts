import type { AssistantLocaleLabels } from "../halves";

/** How this language names what became of one action. */
const RECEIPT_STATUS: Readonly<Record<string, string>> = {
  executed: "eseguito",
  staged: "preparato",
  partial: "fatto in parte",
  rejected: "rifiutato",
  "awaiting-approval": "in attesa di te",
  cancelled: "annullato",
  stale: "non aggiornato",
  failed: "non riuscito",
};

/** How this language names the capabilities a reader is asked to confirm. */
const CAPABILITY: Readonly<Record<string, string>> = {
  "edit.cells": "modificare celle",
  "rows.add": "aggiungere righe",
  "rows.delete": "eliminare righe",
  "rows.reorder": "riordinare righe",
  "export.run": "esportare",
};

/**
 * Italian (`it`): the strings the assistant and its proposals draw.
 */
export const itAssistant: AssistantLocaleLabels = {
  proposalValueUnavailable: "Non disponibile",
  proposalSummary: ({ changes, rows }) => {
    const left =
      changes === 1
        ? "1 modifica proposta"
        : "{c} modifiche proposte".replace("{c}", String(changes));
    if (rows <= 1) return left;
    return `${left} ${"su {r} righe".replace("{r}", String(rows))}`;
  },
  reviewAllProposals: (count) =>
    "Rivedi tutte le {c} modifiche".replace("{c}", String(count)),
  backToConversation: "Torna alla conversazione",
  approveAllProposals: "Approva tutto",
  approveRemainingProposals: "Approva il resto",
  rejectAllProposals: "Rifiuta tutto",
  rejectRemainingProposals: "Rifiuta il resto",
  alwaysAllowProposal: "Consenti sempre",
  proposalTally: ({ pending, approved, rejected }) =>
    "{a} approvate · {j} rifiutate · {p} rimaste"
      .replace("{a}", String(approved))
      .replace("{j}", String(rejected))
      .replace("{p}", String(pending)),
  approvalWaitingElsewhere: "Una modifica attende la tua decisione.",
  proposalChange: ({ row, column, before, after }) => {
    const field = column ? `${row} · ${column}` : row;
    if (before === undefined && after === undefined) return field;
    return `${field}: ${before ?? "—"} → ${after ?? "—"}`;
  },
  assistantTitle: "Assistente tabella",
  assistantOpen: "Chiedi all’IA",
  assistantClose: "Chiudi",
  assistantSettings: "Impostazioni assistente",
  assistantEmpty: "Cosa vuoi fare con questa tabella?",
  assistantPlaceholder: "Chiedi di questa tabella…",
  assistantSend: "Invia",
  assistantStop: "Ferma",
  assistantVoiceStart: "Detta",
  assistantVoiceStop: "Interrompi dettatura",
  assistantVoiceListening: "In ascolto",
  assistantVoiceMessage: "Messaggio vocale",
  assistantVoiceLanguage: "Lingua della dettatura",
  assistantYou: "Tu",
  assistantSpeaker: "Assistente",
  assistantNewMessages: "Nuovi messaggi",
  assistantUnavailable: "L’assistente non è connesso.",
  assistantDetached:
    "La connessione è caduta. Il lavoro potrebbe essere ancora in corso.",
  assistantRejoin: "Riprendi",
  assistantProgress: (done, total) =>
    total === undefined
      ? `${String(done)} completati`
      : `${String(done)} di ${String(total)}`,
  assistantBackToTable: "Torna alla tabella",
  assistantDetail: "Dettagli",
  assistantSaveInTable: "Salva nella tabella per mantenere questa modifica.",
  assistantUndo: "Annulla",
  assistantUnresolved: (code) =>
    (
      ({
        "continuation-exhausted":
          "Richiede più passaggi di quanti ne consenta un turno. Chiedine una parte.",
        "continuation-limit":
          "Richiede più passaggi di quanti ne consenta un turno. Chiedine una parte.",
        "resume-limit":
          "Richiede più passaggi di quanti ne consenta un turno. Chiedine una parte.",
        "discovery-exhausted": "L’assistente non ha capito come farlo qui.",
        "repeated-plan":
          "L’assistente ha chiesto due volte la stessa cosa e si è fermato.",
        "question-unanswered": "Serve una tua risposta per completare.",
        "approval-unavailable":
          "Serve un’approvazione e non c’è a chi chiederla.",
        "interrupt-unsupported":
          "L’assistente ha chiesto qualcosa che questa tabella non sa fare.",
        "output-denied": "Una parte non è stata autorizzata a eseguire.",
        "not-run": "Non è stato eseguito.",
      }) as Record<string, string>
    )[code],
  assistantUndoBlocked: (code) =>
    (
      ({
        "table-moved": "La tabella è cambiata da allora.",
        "cannot-restore": "Una parte non può essere ripristinata.",
      }) as Record<string, string>
    )[code],
  assistantAnswerLabel: "La tua risposta",
  assistantAnswerPlaceholder: "Scrivi una risposta",
  assistantAnswerSend: "Rispondi",
  assistantAlwaysAllowedTitle: "Non chiede più per",
  assistantAlwaysAllowedRevoke: (capability) =>
    `Chiedi di nuovo per ${CAPABILITY[capability] ?? capability}`,
  assistantCapabilityName: (capability) => CAPABILITY[capability],
  assistantActions: (count) =>
    count === 1 ? "1 azione" : `${String(count)} azioni`,
  assistantActionsTitle: "Cosa ha cambiato questo turno",
  assistantUndoAll: "Annulla tutto",
  assistantExamples: "Scorciatoie",
  assistantReceiptChange: ({ before, after }) =>
    `Modificato da ${before} a ${after}`,
  assistantReceiptProposed: ({ before, after }) =>
    `Proposto: da ${before} a ${after}`,
  assistantReceiptAction: ({ kind, status, cleared }) => {
    if (!kind) return undefined;
    const scope = cleared ? `${kind}-cleared` : kind;
    return (
      {
        "filter/executed": "Filtro applicato",
        "filter/staged": "Filtro preparato",
        "sort/executed": "Ordinato",
        "group/executed": "Raggruppato",
        "pin/executed": "Colonna bloccata",
        "edit/executed": "Salvato",
        "edit/staged": "Modifica preparata — non salvata",
        "edit/awaiting-approval": "Modifica in attesa di approvazione",
        "edit/partial": "Alcune modifiche salvate, altre rifiutate",
        "edit/rejected": "Modifica rifiutata",
        "filter-cleared/executed": "Filtri rimossi",
        "sort-cleared/executed": "Ordinamento rimosso",
        "search/executed": "Ricerca applicata",
        "search-cleared/executed": "Ricerca cancellata",
        "group-cleared/executed": "Raggruppamento rimosso",
        "pin-cleared/executed": "Colonna non più fissata",
        "pinRow/executed": "Riga fissata",
        "pinRow-cleared/executed": "Riga non più fissata",
        "page/executed": "Pagina cambiata",
        "aggregate/executed": "Totali modificati",
        "select/executed": "Selezione modificata",
        "read/executed": "Tabella letta",
        "operation/executed": "Eseguito",
        "operation/awaiting-approval": "In attesa di te",
        "operation/rejected": "Rifiutato",
        "export/executed": "Esportato",
        "add/executed": "Riga aggiunta",
        "add/awaiting-approval": "Nuova riga in attesa di approvazione",
        "add/rejected": "Nuova riga rifiutata",
        "delete/executed": "Righe eliminate",
        "delete/awaiting-approval": "Eliminazione in attesa di approvazione",
        "delete/partial": "Alcune righe eliminate, altre mantenute",
        "delete/rejected": "Eliminazione rifiutata",
        "reorder/executed": "Righe spostate",
      } as Record<string, string>
    )[`${scope}/${status}`];
  },
  assistantReceiptTerms: ({ kind, terms, direction }) => {
    const parts = (terms ?? [])
      .map((term) => {
        if (!term.column) return term.value;
        if (!term.value) return term.column;
        return kind === "edit"
          ? `${term.column} impostato su ${term.value}`
          : `${term.column}: ${term.value}`;
      })
      .filter((part): part is string => Boolean(part));
    if (parts.length === 0) return undefined;
    const joined = parts.join(", ");
    if (!direction) return joined;
    return `${joined}, ${direction === "desc" ? "decrescente" : "crescente"}`;
  },
  assistantConnection: (status) =>
    ({
      idle: "Inattivo",
      connecting: "Connessione…",
      ready: "Pronto",
      sending: "In corso…",
      "awaiting-approval": "In attesa di te",
      "awaiting-user": "In attesa di te",
      error: "Errore",
      disconnected: "Non connesso",
    })[status] ?? "Pronto",
  assistantReceiptStatus: (status) => RECEIPT_STATUS[status] ?? status,
};
