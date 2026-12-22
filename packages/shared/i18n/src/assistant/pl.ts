import type { AssistantLocaleLabels } from "../halves";

/** How this language names what became of one action. */
const RECEIPT_STATUS: Readonly<Record<string, string>> = {
  executed: "wykonano",
  staged: "przygotowano",
  partial: "wykonano częściowo",
  rejected: "odrzucono",
  "awaiting-approval": "oczekuje na zatwierdzenie",
  cancelled: "anulowano",
  stale: "przestarzałe",
  failed: "niepowodzenie",
};

/** How this language names the capabilities a reader is asked to confirm. */
const CAPABILITY: Readonly<Record<string, string>> = {
  "edit.cells": "edytuj komórki",
  "rows.add": "dodaj wiersze",
  "rows.delete": "usuń wiersze",
  "rows.reorder": "zmień kolejność wierszy",
  "export.run": "eksportuj",
};

/**
 * Polish (`pl`): the strings the assistant and its proposals draw.
 */
export const plAssistant: AssistantLocaleLabels = {
  proposalValueUnavailable: "Niedostępne",
  proposalSummary: ({ changes, rows }) => {
    const left =
      changes === 1
        ? "1 zaproponowana zmiana"
        : "{c} zaproponowanych zmian".replace("{c}", String(changes));
    if (rows <= 1) return left;
    return `${left} ${"w {r} wierszach".replace("{r}", String(rows))}`;
  },
  reviewAllProposals: (count) =>
    "Przejrzyj {c} zmian".replace("{c}", String(count)),
  backToConversation: "Wróć do rozmowy",
  approveAllProposals: "Zatwierdź wszystko",
  approveRemainingProposals: "Zatwierdź pozostałe",
  rejectAllProposals: "Odrzuć wszystko",
  rejectRemainingProposals: "Odrzuć pozostałe",
  alwaysAllowProposal: "Zawsze zezwalaj",
  proposalTally: ({ pending, approved, rejected }) =>
    "{a} zatwierdzono · {j} odrzucono · {p} oczekuje"
      .replace("{a}", String(approved))
      .replace("{j}", String(rejected))
      .replace("{p}", String(pending)),
  approvalWaitingElsewhere: "Zmiana czeka na Twoją decyzję.",
  proposalChange: ({ row, column, before, after }) => {
    const field = column ? `${row} · ${column}` : row;
    if (before === undefined && after === undefined) return field;
    return `${field}: ${before ?? "—"} → ${after ?? "—"}`;
  },
  assistantTitle: "Asystent tabeli",
  assistantOpen: "Zapytaj AI",
  assistantClose: "Zamknij",
  assistantSettings: "Ustawienia asystenta",
  assistantEmpty: "Co chcesz zrobić z tą tabelą?",
  assistantPlaceholder: "Zadaj pytanie o tej tabeli…",
  assistantSend: "Wyślij",
  assistantStop: "Zatrzymaj",
  assistantVoiceStart: "Dyktuj",
  assistantVoiceStop: "Zatrzymaj dyktowanie",
  assistantVoiceListening: "Słucham",
  assistantVoiceMessage: "Wiadomość głosowa",
  assistantVoiceLanguage: "Język dyktowania",
  assistantYou: "Ty",
  assistantSpeaker: "Asystent",
  assistantNewMessages: "Nowe wiadomości",
  assistantUnavailable: "Asystent nie jest podłączony.",
  assistantDetached:
    "Połączenie zostało utracone. Praca może być nadal w toku.",
  assistantRejoin: "Wznów",
  assistantProgress: (done, total) =>
    total === undefined
      ? `${String(done)} wykonano`
      : `${String(done)} z ${String(total)}`,
  assistantBackToTable: "Wróć do tabeli",
  assistantDetail: "Szczegóły",
  assistantSaveInTable: "Zapisz w tabeli, aby zachować tę zmianę.",
  assistantUndo: "Cofnij",
  assistantUnresolved: (code) =>
    (
      ({
        "continuation-exhausted":
          "To wymaga więcej kroków niż pozwala na to jeden cykl. Poproś o część.",
        "continuation-limit":
          "To wymaga więcej kroków niż pozwala na to jeden cykl. Poproś o część.",
        "resume-limit":
          "To wymaga więcej kroków niż pozwala na to jeden cykl. Poproś o część.",
        "discovery-exhausted": "Asystent nie wiedział, jak tego tutaj dokonać.",
        "repeated-plan": "Asystent prosił o to samo dwa razy i się zatrzymał.",
        "question-unanswered": "To wymaga Twojej odpowiedzi, aby zakończyć.",
        "approval-unavailable":
          "To wymaga zatwierdzenia, a nie ma miejsca, aby o nie poprosić.",
        "interrupt-unsupported":
          "Asystent poprosił o coś, czego ta tabela nie potrafi zrobić.",
        "output-denied": "Część tego nie została wykonana.",
        "not-run": "To nie zostało uruchomione.",
      }) as Record<string, string>
    )[code],
  assistantUndoBlocked: (code) =>
    (
      ({
        "table-moved": "Tabela od tego czasu się zmieniła.",
        "cannot-restore": "Część tego nie może zostać cofnięta.",
      }) as Record<string, string>
    )[code],
  assistantAnswerLabel: "Twoja odpowiedź",
  assistantAnswerPlaceholder: "Napisz odpowiedź",
  assistantAnswerSend: "Odpowiedz",
  assistantAlwaysAllowedTitle: "Nie pytaj już o",
  assistantAlwaysAllowedRevoke: (capability) =>
    `Zapytaj ponownie o ${CAPABILITY[capability] ?? capability}`,
  assistantCapabilityName: (capability) => CAPABILITY[capability],
  assistantActions: (count) =>
    count === 1 ? "1 akcja" : `${String(count)} akcji`,
  assistantActionsTitle: "Co zostało zmienione w tej turze",
  assistantUndoAll: "Cofnij wszystko",
  assistantExamples: "Skróty",
  assistantReceiptChange: ({ before, after }) =>
    `Zmieniono z ${before} na ${after}`,
  assistantReceiptProposed: ({ before, after }) =>
    `Proponowane: z ${before} na ${after}`,
  assistantReceiptAction: ({ kind, status, cleared }) => {
    if (!kind) return undefined;
    const scope = cleared ? `${kind}-cleared` : kind;
    return (
      {
        "filter/executed": "Filtr zastosowany",
        "filter/staged": "Filtr przygotowany",
        "sort/executed": "Posortowano",
        "group/executed": "Zgrupowano",
        "pin/executed": "Kolumna przypięta",
        "edit/executed": "Zapisano",
        "edit/staged": "Edycja przygotowana — bez zapisywania",
        "edit/awaiting-approval": "Edycja oczekuje na zatwierdzenie",
        "edit/partial": "Część edycji została zapisana, a część odrzucona",
        "edit/rejected": "Edycja odrzucona",
        "filter-cleared/executed": "Wyczyszczono filtry",
        "sort-cleared/executed": "Usunięto sortowanie",
        "search/executed": "Zastosowano wyszukiwanie",
        "search-cleared/executed": "Wyczyszczono wyszukiwanie",
        "group-cleared/executed": "Usunięto grupowanie",
        "pin-cleared/executed": "Odepnij kolumnę",
        "pinRow/executed": "Wiersz przypięty",
        "pinRow-cleared/executed": "Wiersz odpięty",
        "page/executed": "Zmieniono stronę",
        "aggregate/executed": "Zmieniono sumy",
        "select/executed": "Zmieniono zaznaczenie",
        "read/executed": "Tabela została sprawdzona",
        "operation/executed": "Wykonano",
        "operation/awaiting-approval": "Czeka na Ciebie",
        "operation/rejected": "Odrzucono",
        "export/executed": "Wyeksportowano",
        "add/executed": "Dodano wiersz",
        "add/awaiting-approval": "Nowy wiersz oczekuje na zatwierdzenie",
        "add/rejected": "Nowy wiersz odrzucony",
        "delete/executed": "Usunięto wiersze",
        "delete/awaiting-approval": "Usunięcie oczekuje na zatwierdzenie",
        "delete/partial": "Część wierszy usunięto, a część zachowano",
        "delete/rejected": "Usunięcie odrzucone",
        "reorder/executed": "Przeniesiono wiersze",
      } as Record<string, string>
    )[`${scope}/${status}`];
  },
  assistantReceiptTerms: ({ kind, terms, direction }) => {
    const parts = (terms ?? [])
      .map((term) => {
        if (!term.column) return term.value;
        if (!term.value) return term.column;
        return kind === "edit"
          ? `${term.column} ustawiono na ${term.value}`
          : `${term.column}: ${term.value}`;
      })
      .filter((part): part is string => Boolean(part));
    if (parts.length === 0) return undefined;
    const joined = parts.join(", ");
    if (!direction) return joined;
    return `${joined}, ${direction === "desc" ? "malejąco" : "rosnąco"}`;
  },
  assistantConnection: (status) =>
    ({
      idle: "Bezczynny",
      connecting: "Łączenie…",
      ready: "Gotowe",
      sending: "Pracuję…",
      "awaiting-approval": "Oczekuje na zatwierdzenie",
      "awaiting-user": "Oczekuje na Ciebie",
      error: "Błąd",
      disconnected: "Brak połączenia",
    })[status] ?? "Gotowe",
  assistantReceiptStatus: (status) => RECEIPT_STATUS[status] ?? status,
};
