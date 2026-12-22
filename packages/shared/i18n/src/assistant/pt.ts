import type { AssistantLocaleLabels } from "../halves";

/** How this language names what became of one action. */
const RECEIPT_STATUS: Readonly<Record<string, string>> = {
  executed: "concluído",
  staged: "preparado",
  partial: "feito em parte",
  rejected: "rejeitado",
  "awaiting-approval": "aguardando você",
  cancelled: "cancelado",
  stale: "desatualizado",
  failed: "falhou",
};

/** How this language names the capabilities a reader is asked to confirm. */
const CAPABILITY: Readonly<Record<string, string>> = {
  "edit.cells": "editar células",
  "rows.add": "adicionar linhas",
  "rows.delete": "excluir linhas",
  "rows.reorder": "reordenar linhas",
  "export.run": "exportar",
};

/**
 * Portuguese (`pt`): the strings the assistant and its proposals draw.
 */
export const ptAssistant: AssistantLocaleLabels = {
  proposalValueUnavailable: "Indisponível",
  proposalSummary: ({ changes, rows }) => {
    const left =
      changes === 1
        ? "1 alteração proposta"
        : "{c} alterações propostas".replace("{c}", String(changes));
    if (rows <= 1) return left;
    return `${left} ${"em {r} linhas".replace("{r}", String(rows))}`;
  },
  reviewAllProposals: (count) =>
    "Rever as {c} alterações".replace("{c}", String(count)),
  backToConversation: "Voltar à conversa",
  approveAllProposals: "Aprovar tudo",
  approveRemainingProposals: "Aprovar o resto",
  rejectAllProposals: "Rejeitar tudo",
  rejectRemainingProposals: "Rejeitar o resto",
  alwaysAllowProposal: "Permitir sempre",
  proposalTally: ({ pending, approved, rejected }) =>
    "{a} aprovadas · {j} rejeitadas · {p} restantes"
      .replace("{a}", String(approved))
      .replace("{j}", String(rejected))
      .replace("{p}", String(pending)),
  approvalWaitingElsewhere: "Uma alteração aguarda a sua decisão.",
  proposalChange: ({ row, column, before, after }) => {
    const field = column ? `${row} · ${column}` : row;
    if (before === undefined && after === undefined) return field;
    return `${field}: ${before ?? "—"} → ${after ?? "—"}`;
  },
  assistantTitle: "Assistente da tabela",
  assistantOpen: "Perguntar à IA",
  assistantClose: "Fechar",
  assistantSettings: "Configurações do assistente",
  assistantEmpty: "O que você quer fazer com esta tabela?",
  assistantPlaceholder: "Pergunte sobre esta tabela…",
  assistantSend: "Enviar",
  assistantStop: "Parar",
  assistantVoiceStart: "Ditar",
  assistantVoiceStop: "Parar o ditado",
  assistantVoiceListening: "A ouvir",
  assistantVoiceMessage: "Mensagem de voz",
  assistantVoiceLanguage: "Idioma do ditado",
  assistantYou: "Você",
  assistantSpeaker: "Assistente",
  assistantNewMessages: "Novas mensagens",
  assistantUnavailable: "O assistente não está conectado.",
  assistantDetached:
    "A conexão caiu. O trabalho pode ainda estar em andamento.",
  assistantRejoin: "Reconectar",
  assistantProgress: (done, total) =>
    total === undefined
      ? `${String(done)} concluídos`
      : `${String(done)} de ${String(total)}`,
  assistantBackToTable: "Voltar à tabela",
  assistantDetail: "Detalhes",
  assistantSaveInTable: "Salve na tabela para manter esta alteração.",
  assistantUndo: "Desfazer",
  assistantUnresolved: (code) =>
    (
      ({
        "continuation-exhausted":
          "Isso exige mais etapas do que um turno permite. Peça uma parte.",
        "continuation-limit":
          "Isso exige mais etapas do que um turno permite. Peça uma parte.",
        "resume-limit":
          "Isso exige mais etapas do que um turno permite. Peça uma parte.",
        "discovery-exhausted":
          "O assistente não descobriu como fazer isso aqui.",
        "repeated-plan": "O assistente pediu a mesma coisa duas vezes e parou.",
        "question-unanswered":
          "Isso precisa de uma resposta sua para concluir.",
        "approval-unavailable":
          "Isso precisa de aprovação e não há onde pedi-la.",
        "interrupt-unsupported":
          "O assistente pediu algo que esta tabela não faz.",
        "output-denied": "Parte disso não teve permissão para executar.",
        "not-run": "Isso não foi executado.",
      }) as Record<string, string>
    )[code],
  assistantUndoBlocked: (code) =>
    (
      ({
        "table-moved": "A tabela mudou desde então.",
        "cannot-restore": "Parte disto não pode ser revertida.",
      }) as Record<string, string>
    )[code],
  assistantAnswerLabel: "Sua resposta",
  assistantAnswerPlaceholder: "Digite uma resposta",
  assistantAnswerSend: "Responder",
  assistantAlwaysAllowedTitle: "Não pergunta mais sobre",
  assistantAlwaysAllowedRevoke: (capability) =>
    `Perguntar sobre ${CAPABILITY[capability] ?? capability} novamente`,
  assistantCapabilityName: (capability) => CAPABILITY[capability],
  assistantActions: (count) =>
    count === 1 ? "1 ação" : `${String(count)} ações`,
  assistantActionsTitle: "O que esta vez mudou",
  assistantUndoAll: "Desfazer tudo",
  assistantExamples: "Atalhos",
  assistantReceiptChange: ({ before, after }) =>
    `Alterado de ${before} para ${after}`,
  assistantReceiptProposed: ({ before, after }) =>
    `Proposto: de ${before} para ${after}`,
  assistantReceiptAction: ({ kind, status, cleared }) => {
    if (!kind) return undefined;
    const scope = cleared ? `${kind}-cleared` : kind;
    return (
      {
        "filter/executed": "Filtro aplicado",
        "filter/staged": "Filtro preparado",
        "sort/executed": "Ordenado",
        "group/executed": "Agrupado",
        "pin/executed": "Coluna fixada",
        "edit/executed": "Guardado",
        "edit/staged": "Edição preparada — não guardada",
        "edit/awaiting-approval": "Edição a aguardar aprovação",
        "edit/partial": "Algumas edições guardadas, outras recusadas",
        "edit/rejected": "Edição recusada",
        "filter-cleared/executed": "Filtros removidos",
        "sort-cleared/executed": "Ordenação removida",
        "search/executed": "Pesquisa aplicada",
        "search-cleared/executed": "Pesquisa limpa",
        "group-cleared/executed": "Agrupamento removido",
        "pin-cleared/executed": "Coluna desafixada",
        "pinRow/executed": "Linha fixada",
        "pinRow-cleared/executed": "Linha desafixada",
        "page/executed": "Página alterada",
        "aggregate/executed": "Totais alterados",
        "select/executed": "Seleção alterada",
        "read/executed": "Tabela consultada",
        "operation/executed": "Executado",
        "operation/awaiting-approval": "Aguardando você",
        "operation/rejected": "Recusado",
        "export/executed": "Exportado",
        "add/executed": "Linha adicionada",
        "add/awaiting-approval": "Nova linha aguardando aprovação",
        "add/rejected": "Nova linha recusada",
        "delete/executed": "Linhas excluídas",
        "delete/awaiting-approval": "Exclusão aguardando aprovação",
        "delete/partial": "Algumas linhas excluídas, outras mantidas",
        "delete/rejected": "Exclusão recusada",
        "reorder/executed": "Linhas movidas",
      } as Record<string, string>
    )[`${scope}/${status}`];
  },
  assistantReceiptTerms: ({ kind, terms, direction }) => {
    const parts = (terms ?? [])
      .map((term) => {
        if (!term.column) return term.value;
        if (!term.value) return term.column;
        return kind === "edit"
          ? `${term.column} definido como ${term.value}`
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
      idle: "Ocioso",
      connecting: "Conectando…",
      ready: "Pronto",
      sending: "Trabalhando…",
      "awaiting-approval": "Aguardando você",
      "awaiting-user": "Aguardando você",
      error: "Erro",
      disconnected: "Sem conexão",
    })[status] ?? "Pronto",
  assistantReceiptStatus: (status) => RECEIPT_STATUS[status] ?? status,
};
