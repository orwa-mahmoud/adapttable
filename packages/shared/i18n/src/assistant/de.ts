import type { AssistantLocaleLabels } from "../halves";
import { proposalChange, proposalSummary, receiptTerms } from "./phrases";

/** How this language names what became of one action. */
const RECEIPT_STATUS: Readonly<Record<string, string>> = {
  executed: "erledigt",
  staged: "vorgemerkt",
  partial: "teilweise erledigt",
  rejected: "abgelehnt",
  "awaiting-approval": "wartet auf Sie",
  cancelled: "abgebrochen",
  stale: "veraltet",
  failed: "fehlgeschlagen",
};

/** How this language names the capabilities a reader is asked to confirm. */
const CAPABILITY: Readonly<Record<string, string>> = {
  "edit.cells": "Zellen bearbeiten",
  "rows.add": "Zeilen hinzufügen",
  "rows.delete": "Zeilen löschen",
  "rows.reorder": "Zeilen umsortieren",
  "export.run": "Exportieren",
};

/**
 * German (`de`): the strings the assistant and its proposals draw.
 */
export const deAssistant: AssistantLocaleLabels = {
  proposalValueUnavailable: "Nicht verfügbar",
  proposalSummary: proposalSummary(
    "1 vorgeschlagene Änderung",
    "{c} vorgeschlagene Änderungen",
    "in {r} Zeilen"
  ),
  reviewAllProposals: (count) =>
    "Alle {c} Änderungen prüfen".replace("{c}", String(count)),
  backToConversation: "Zurück zur Unterhaltung",
  approveAllProposals: "Alle genehmigen",
  approveRemainingProposals: "Rest genehmigen",
  rejectAllProposals: "Alle ablehnen",
  rejectRemainingProposals: "Rest ablehnen",
  alwaysAllowProposal: "Immer zulassen",
  proposalTally: ({ pending, approved, rejected }) =>
    "{a} genehmigt · {j} abgelehnt · {p} offen"
      .replace("{a}", String(approved))
      .replace("{j}", String(rejected))
      .replace("{p}", String(pending)),
  approvalWaitingElsewhere: "Eine Änderung wartet auf Ihre Entscheidung.",
  proposalChange: proposalChange("→"),
  assistantTitle: "Tabellenassistent",
  assistantOpen: "KI fragen",
  assistantClose: "Schließen",
  assistantSettings: "Assistenteneinstellungen",
  assistantEmpty: "Was möchten Sie mit dieser Tabelle tun?",
  assistantPlaceholder: "Fragen Sie zu dieser Tabelle…",
  assistantSend: "Senden",
  assistantStop: "Stoppen",
  assistantVoiceStart: "Diktieren",
  assistantVoiceStop: "Diktat beenden",
  assistantVoiceListening: "Hört zu",
  assistantVoiceMessage: "Sprachnachricht",
  assistantVoiceLanguage: "Diktatsprache",
  assistantYou: "Sie",
  assistantSpeaker: "Assistent",
  assistantNewMessages: "Neue Nachrichten",
  assistantUnavailable: "Der Assistent ist nicht verbunden.",
  assistantDetached:
    "Die Verbindung wurde getrennt. Die Arbeit läuft möglicherweise weiter.",
  assistantRejoin: "Wieder verbinden",
  assistantProgress: (done, total) =>
    total === undefined
      ? `${String(done)} erledigt`
      : `${String(done)} von ${String(total)}`,
  assistantBackToTable: "Zurück zur Tabelle",
  assistantDetail: "Details",
  assistantSaveInTable:
    "In der Tabelle speichern, um diese Änderung zu behalten.",
  assistantUndo: "Rückgängig",
  assistantUnresolved: (code) =>
    (
      ({
        "continuation-exhausted":
          "Das braucht mehr Schritte, als ein Durchgang erlaubt. Fragen Sie nach einem Teil.",
        "continuation-limit":
          "Das braucht mehr Schritte, als ein Durchgang erlaubt. Fragen Sie nach einem Teil.",
        "resume-limit":
          "Das braucht mehr Schritte, als ein Durchgang erlaubt. Fragen Sie nach einem Teil.",
        "discovery-exhausted":
          "Der Assistent konnte nicht herausfinden, wie das hier geht.",
        "repeated-plan":
          "Der Assistent hat dasselbe zweimal angefragt und gestoppt.",
        "question-unanswered": "Das braucht erst eine Antwort von Ihnen.",
        "approval-unavailable":
          "Das braucht eine Freigabe, und es gibt niemanden zu fragen.",
        "interrupt-unsupported":
          "Der Assistent hat etwas angefragt, das diese Tabelle nicht kann.",
        "output-denied": "Ein Teil davon durfte nicht ausgeführt werden.",
        "not-run": "Das wurde nicht ausgeführt.",
        "request-failed":
          "Der Assistent konnte nicht antworten. Versuchen Sie es erneut oder fragen Sie anders.",
        "undo-failed":
          "Das wurde nicht rückgängig gemacht. Die Tabelle hat sich vielleicht seitdem geändert. Prüfen Sie sie und machen Sie es selbst rückgängig.",
      }) as Record<string, string>
    )[code],
  assistantUndoBlocked: (code) =>
    (
      ({
        "table-moved": "Die Tabelle hat sich seitdem geändert.",
        "cannot-restore": "Ein Teil davon lässt sich nicht zurücknehmen.",
      }) as Record<string, string>
    )[code],
  assistantAnswerLabel: "Ihre Antwort",
  assistantAnswerPlaceholder: "Antwort eingeben",
  assistantAnswerSend: "Antworten",
  assistantAlwaysAllowedTitle: "Wird nicht mehr gefragt",
  assistantAlwaysAllowedRevoke: (capability) =>
    `Wieder nach ${CAPABILITY[capability] ?? capability} fragen`,
  assistantCapabilityName: (capability) => CAPABILITY[capability],
  assistantActions: (count) =>
    count === 1 ? "1 Aktion" : `${String(count)} Aktionen`,
  assistantActionsTitle: "Was dieser Zug geändert hat",
  assistantUndoAll: "Alles rückgängig",
  assistantExamples: "Kurzbefehle",
  assistantReceiptChange: ({ before, after }) =>
    `Von ${before} zu ${after} geändert`,
  assistantReceiptProposed: ({ before, after }) =>
    `Vorgeschlagen: von ${before} zu ${after}`,
  assistantReceiptAction: ({ kind, status, cleared }) => {
    if (!kind) return undefined;
    const scope = cleared ? `${kind}-cleared` : kind;
    return (
      {
        "filter/executed": "Filter angewendet",
        "filter/staged": "Filter vorgemerkt",
        "sort/executed": "Sortiert",
        "group/executed": "Gruppiert",
        "pin/executed": "Spalte angeheftet",
        "edit/executed": "Gespeichert",
        "edit/staged": "Änderung vorgemerkt — nicht gespeichert",
        "edit/awaiting-approval": "Änderung wartet auf Freigabe",
        "edit/partial": "Einige Änderungen gespeichert, einige abgelehnt",
        "edit/rejected": "Änderung abgelehnt",
        "filter-cleared/executed": "Filter entfernt",
        "sort-cleared/executed": "Sortierung aufgehoben",
        "search/executed": "Gesucht",
        "search-cleared/executed": "Suche gelöscht",
        "group-cleared/executed": "Gruppierung aufgehoben",
        "pin-cleared/executed": "Anheftung aufgehoben",
        "pinRow/executed": "Zeile angeheftet",
        "pinRow-cleared/executed": "Zeile gelöst",
        "page/executed": "Seite gewechselt",
        "aggregate/executed": "Summen geändert",
        "select/executed": "Auswahl geändert",
        "read/executed": "Tabelle gelesen",
        "operation/executed": "Ausgeführt",
        "operation/awaiting-approval": "Wartet auf Sie",
        "operation/rejected": "Abgelehnt",
        "export/executed": "Exportiert",
        "add/executed": "Zeile hinzugefügt",
        "add/awaiting-approval": "Neue Zeile wartet auf Freigabe",
        "add/rejected": "Neue Zeile abgelehnt",
        "delete/executed": "Zeilen gelöscht",
        "delete/awaiting-approval": "Löschen wartet auf Freigabe",
        "delete/partial": "Einige Zeilen gelöscht, andere behalten",
        "delete/rejected": "Löschen abgelehnt",
        "reorder/executed": "Zeilen verschoben",
      } as Record<string, string>
    )[`${scope}/${status}`];
  },
  assistantReceiptTerms: receiptTerms(
    "absteigend",
    "aufsteigend",
    (column, value) => `${column} auf ${value} gesetzt`
  ),
  assistantConnection: (status) =>
    ({
      idle: "Bereit",
      connecting: "Verbinden…",
      ready: "Bereit",
      sending: "Arbeitet…",
      "awaiting-approval": "Wartet auf Sie",
      "awaiting-user": "Wartet auf Sie",
      error: "Fehler",
      disconnected: "Nicht verbunden",
    })[status] ?? "Bereit",
  assistantReceiptStatus: (status) => RECEIPT_STATUS[status] ?? status,
};
