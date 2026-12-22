import type { AssistantLocaleLabels } from "../halves";

/** How this language names what became of one action. */
const RECEIPT_STATUS: Readonly<Record<string, string>> = {
  executed: "выполнено",
  staged: "подготовлено",
  partial: "выполнено частично",
  rejected: "отклонено",
  "awaiting-approval": "ждёт вас",
  cancelled: "отменено",
  stale: "устарело",
  failed: "не удалось",
};

/** How this language names the capabilities a reader is asked to confirm. */
const CAPABILITY: Readonly<Record<string, string>> = {
  "edit.cells": "изменение ячеек",
  "rows.add": "добавление строк",
  "rows.delete": "удаление строк",
  "rows.reorder": "изменение порядка строк",
  "export.run": "экспорт",
};

/**
 * Russian (`ru`): the strings the assistant and its proposals draw.
 */
export const ruAssistant: AssistantLocaleLabels = {
  proposalValueUnavailable: "Недоступно",
  proposalSummary: ({ changes, rows }) => {
    const left =
      changes === 1
        ? "1 предложенное изменение"
        : "Предложено изменений: {c}".replace("{c}", String(changes));
    if (rows <= 1) return left;
    return `${left} ${"в {r} строках".replace("{r}", String(rows))}`;
  },
  reviewAllProposals: (count) =>
    "Просмотреть все изменения ({c})".replace("{c}", String(count)),
  backToConversation: "Вернуться к разговору",
  approveAllProposals: "Одобрить все",
  approveRemainingProposals: "Одобрить остальные",
  rejectAllProposals: "Отклонить все",
  rejectRemainingProposals: "Отклонить остальные",
  alwaysAllowProposal: "Всегда разрешать",
  proposalTally: ({ pending, approved, rejected }) =>
    "одобрено {a} · отклонено {j} · осталось {p}"
      .replace("{a}", String(approved))
      .replace("{j}", String(rejected))
      .replace("{p}", String(pending)),
  approvalWaitingElsewhere: "Изменение ждёт вашего решения.",
  proposalChange: ({ row, column, before, after }) => {
    const field = column ? `${row} · ${column}` : row;
    if (before === undefined && after === undefined) return field;
    return `${field}: ${before ?? "—"} → ${after ?? "—"}`;
  },
  assistantTitle: "Помощник таблицы",
  assistantOpen: "Спросить ИИ",
  assistantClose: "Закрыть",
  assistantSettings: "Настройки помощника",
  assistantEmpty: "Что вы хотите сделать с этой таблицей?",
  assistantPlaceholder: "Спросите об этой таблице…",
  assistantSend: "Отправить",
  assistantStop: "Остановить",
  assistantVoiceStart: "Диктовать",
  assistantVoiceStop: "Остановить диктовку",
  assistantVoiceListening: "Слушаю",
  assistantVoiceMessage: "Голосовое сообщение",
  assistantVoiceLanguage: "Язык диктовки",
  assistantYou: "Вы",
  assistantSpeaker: "Помощник",
  assistantNewMessages: "Новые сообщения",
  assistantUnavailable: "Помощник не подключён.",
  assistantDetached: "Соединение прервано. Работа может продолжаться.",
  assistantRejoin: "Подключиться снова",
  assistantProgress: (done, total) =>
    total === undefined
      ? `готово ${String(done)}`
      : `${String(done)} из ${String(total)}`,
  assistantBackToTable: "Вернуться к таблице",
  assistantDetail: "Подробности",
  assistantSaveInTable: "Сохраните в таблице, чтобы оставить это изменение.",
  assistantUndo: "Отменить",
  assistantUnresolved: (code) =>
    (
      ({
        "continuation-exhausted":
          "Это требует больше шагов, чем допускает один ход. Попросите часть.",
        "continuation-limit":
          "Это требует больше шагов, чем допускает один ход. Попросите часть.",
        "resume-limit":
          "Это требует больше шагов, чем допускает один ход. Попросите часть.",
        "discovery-exhausted": "Ассистент не понял, как это сделать здесь.",
        "repeated-plan":
          "Ассистент дважды запросил одно и то же и остановился.",
        "question-unanswered": "Для завершения нужен ваш ответ.",
        "approval-unavailable": "Нужно подтверждение, а спросить негде.",
        "interrupt-unsupported":
          "Ассистент запросил то, чего эта таблица не умеет.",
        "output-denied": "Часть этого не была разрешена.",
        "not-run": "Это не выполнялось.",
      }) as Record<string, string>
    )[code],
  assistantUndoBlocked: (code) =>
    (
      ({
        "table-moved": "Таблица изменилась с тех пор.",
        "cannot-restore": "Часть этого вернуть нельзя.",
      }) as Record<string, string>
    )[code],
  assistantAnswerLabel: "Ваш ответ",
  assistantAnswerPlaceholder: "Введите ответ",
  assistantAnswerSend: "Ответить",
  assistantAlwaysAllowedTitle: "Больше не спрашивать о",
  assistantAlwaysAllowedRevoke: (capability) =>
    `Снова спрашивать о: ${CAPABILITY[capability] ?? capability}`,
  assistantCapabilityName: (capability) => CAPABILITY[capability],
  assistantActions: (count) =>
    count === 1 ? "1 действие" : `Действий: ${String(count)}`,
  assistantActionsTitle: "Что изменил этот ход",
  assistantUndoAll: "Отменить всё",
  assistantExamples: "Быстрые команды",
  assistantReceiptChange: ({ before, after }) =>
    `Изменено с ${before} на ${after}`,
  assistantReceiptProposed: ({ before, after }) =>
    `Предложено: с ${before} на ${after}`,
  assistantReceiptAction: ({ kind, status, cleared }) => {
    if (!kind) return undefined;
    const scope = cleared ? `${kind}-cleared` : kind;
    return (
      {
        "filter/executed": "Фильтр применён",
        "filter/staged": "Фильтр подготовлен",
        "sort/executed": "Отсортировано",
        "group/executed": "Сгруппировано",
        "pin/executed": "Столбец закреплён",
        "edit/executed": "Сохранено",
        "edit/staged": "Изменение подготовлено — не сохранено",
        "edit/awaiting-approval": "Изменение ждёт подтверждения",
        "edit/partial": "Часть изменений сохранена, часть отклонена",
        "edit/rejected": "Изменение отклонено",
        "filter-cleared/executed": "Фильтры сброшены",
        "sort-cleared/executed": "Сортировка сброшена",
        "search/executed": "Поиск применён",
        "search-cleared/executed": "Поиск очищен",
        "group-cleared/executed": "Группировка сброшена",
        "pin-cleared/executed": "Столбец откреплён",
        "pinRow/executed": "Строка закреплена",
        "pinRow-cleared/executed": "Строка откреплена",
        "page/executed": "Страница изменена",
        "aggregate/executed": "Итоги изменены",
        "select/executed": "Выделение изменено",
        "read/executed": "Таблица прочитана",
        "operation/executed": "Выполнено",
        "operation/awaiting-approval": "Ожидает вас",
        "operation/rejected": "Отклонено",
        "export/executed": "Экспортировано",
        "add/executed": "Строка добавлена",
        "add/awaiting-approval": "Новая строка ожидает подтверждения",
        "add/rejected": "Новая строка отклонена",
        "delete/executed": "Строки удалены",
        "delete/awaiting-approval": "Удаление ожидает подтверждения",
        "delete/partial": "Часть строк удалена, часть оставлена",
        "delete/rejected": "Удаление отклонено",
        "reorder/executed": "Строки перемещены",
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
    return `${joined}, ${direction === "desc" ? "по убыванию" : "по возрастанию"}`;
  },
  assistantConnection: (status) =>
    ({
      idle: "Ожидание",
      connecting: "Подключение…",
      ready: "Готов",
      sending: "Выполняется…",
      "awaiting-approval": "Ждёт вас",
      "awaiting-user": "Ждёт вас",
      error: "Ошибка",
      disconnected: "Нет подключения",
    })[status] ?? "Готов",
  assistantReceiptStatus: (status) => RECEIPT_STATUS[status] ?? status,
};
