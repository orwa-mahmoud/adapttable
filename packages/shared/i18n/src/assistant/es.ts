import type { AssistantLocaleLabels } from "../halves";

/** How this language names what became of one action. */
const RECEIPT_STATUS: Readonly<Record<string, string>> = {
  executed: "hecho",
  staged: "preparado",
  partial: "hecho en parte",
  rejected: "rechazado",
  "awaiting-approval": "esperándote",
  cancelled: "cancelado",
  stale: "desactualizado",
  failed: "falló",
};

/** How this language names the capabilities a reader is asked to confirm. */
const CAPABILITY: Readonly<Record<string, string>> = {
  "edit.cells": "editar celdas",
  "rows.add": "añadir filas",
  "rows.delete": "eliminar filas",
  "rows.reorder": "reordenar filas",
  "export.run": "exportar",
};

/**
 * Spanish (`es`): the strings the assistant and its proposals draw.
 */
export const esAssistant: AssistantLocaleLabels = {
  proposalValueUnavailable: "No disponible",
  proposalSummary: ({ changes, rows }) => {
    const left =
      changes === 1
        ? "1 cambio propuesto"
        : "{c} cambios propuestos".replace("{c}", String(changes));
    if (rows <= 1) return left;
    return `${left} ${"en {r} filas".replace("{r}", String(rows))}`;
  },
  reviewAllProposals: (count) =>
    "Revisar los {c} cambios".replace("{c}", String(count)),
  backToConversation: "Volver a la conversación",
  approveAllProposals: "Aprobar todo",
  approveRemainingProposals: "Aprobar el resto",
  rejectAllProposals: "Rechazar todo",
  rejectRemainingProposals: "Rechazar el resto",
  alwaysAllowProposal: "Permitir siempre",
  proposalTally: ({ pending, approved, rejected }) =>
    "{a} aprobados · {j} rechazados · {p} pendientes"
      .replace("{a}", String(approved))
      .replace("{j}", String(rejected))
      .replace("{p}", String(pending)),
  approvalWaitingElsewhere: "Un cambio espera tu decisión.",
  proposalChange: ({ row, column, before, after }) => {
    const field = column ? `${row} · ${column}` : row;
    if (before === undefined && after === undefined) return field;
    return `${field}: ${before ?? "—"} → ${after ?? "—"}`;
  },
  assistantTitle: "Asistente de tabla",
  assistantOpen: "Preguntar a la IA",
  assistantClose: "Cerrar",
  assistantSettings: "Ajustes del asistente",
  assistantEmpty: "¿Qué quieres hacer con esta tabla?",
  assistantPlaceholder: "Pregunta sobre esta tabla…",
  assistantSend: "Enviar",
  assistantStop: "Detener",
  assistantVoiceStart: "Dictar",
  assistantVoiceStop: "Detener el dictado",
  assistantVoiceListening: "Escuchando",
  assistantVoiceMessage: "Mensaje de voz",
  assistantVoiceLanguage: "Idioma del dictado",
  assistantYou: "Tú",
  assistantSpeaker: "Asistente",
  assistantNewMessages: "Mensajes nuevos",
  assistantUnavailable: "El asistente no está conectado.",
  assistantDetached:
    "Se perdió la conexión. Es posible que el trabajo siga en curso.",
  assistantRejoin: "Reanudar",
  assistantProgress: (done, total) =>
    total === undefined
      ? `${String(done)} hechos`
      : `${String(done)} de ${String(total)}`,
  assistantBackToTable: "Volver a la tabla",
  assistantDetail: "Detalles",
  assistantSaveInTable: "Guarda en la tabla para conservar este cambio.",
  assistantUndo: "Deshacer",
  assistantUnresolved: (code) =>
    (
      ({
        "continuation-exhausted":
          "Eso requiere más pasos de los que permite un turno. Pida una parte.",
        "continuation-limit":
          "Eso requiere más pasos de los que permite un turno. Pida una parte.",
        "resume-limit":
          "Eso requiere más pasos de los que permite un turno. Pida una parte.",
        "discovery-exhausted": "El asistente no supo cómo hacer eso aquí.",
        "repeated-plan": "El asistente pidió lo mismo dos veces y se detuvo.",
        "question-unanswered": "Eso necesita una respuesta suya para terminar.",
        "approval-unavailable":
          "Eso necesita aprobación y no hay dónde pedirla.",
        "interrupt-unsupported":
          "El asistente pidió algo que esta tabla no puede hacer.",
        "output-denied": "Parte de eso no se permitió ejecutar.",
        "not-run": "Eso no se ejecutó.",
      }) as Record<string, string>
    )[code],
  assistantUndoBlocked: (code) =>
    (
      ({
        "table-moved": "La tabla ha cambiado desde entonces.",
        "cannot-restore": "Parte de esto no se puede revertir.",
      }) as Record<string, string>
    )[code],
  assistantAnswerLabel: "Tu respuesta",
  assistantAnswerPlaceholder: "Escribe una respuesta",
  assistantAnswerSend: "Responder",
  assistantAlwaysAllowedTitle: "Ya no se pregunta por",
  assistantAlwaysAllowedRevoke: (capability) =>
    `Volver a preguntar por ${CAPABILITY[capability] ?? capability}`,
  assistantCapabilityName: (capability) => CAPABILITY[capability],
  assistantActions: (count) =>
    count === 1 ? "1 acción" : `${String(count)} acciones`,
  assistantActionsTitle: "Lo que cambió este turno",
  assistantUndoAll: "Deshacer todo",
  assistantExamples: "Atajos",
  assistantReceiptChange: ({ before, after }) =>
    `Cambiado de ${before} a ${after}`,
  assistantReceiptProposed: ({ before, after }) =>
    `Propuesto: de ${before} a ${after}`,
  assistantReceiptAction: ({ kind, status, cleared }) => {
    if (!kind) return undefined;
    const scope = cleared ? `${kind}-cleared` : kind;
    return (
      {
        "filter/executed": "Filtro aplicado",
        "filter/staged": "Filtro preparado",
        "sort/executed": "Ordenado",
        "group/executed": "Agrupado",
        "pin/executed": "Columna fijada",
        "edit/executed": "Guardado",
        "edit/staged": "Edición preparada — sin guardar",
        "edit/awaiting-approval": "Edición pendiente de aprobación",
        "edit/partial": "Algunas ediciones guardadas, otras rechazadas",
        "edit/rejected": "Edición rechazada",
        "filter-cleared/executed": "Filtros borrados",
        "sort-cleared/executed": "Orden eliminado",
        "search/executed": "Búsqueda aplicada",
        "search-cleared/executed": "Búsqueda borrada",
        "group-cleared/executed": "Agrupación eliminada",
        "pin-cleared/executed": "Columna desanclada",
        "pinRow/executed": "Fila anclada",
        "pinRow-cleared/executed": "Fila desanclada",
        "page/executed": "Página cambiada",
        "aggregate/executed": "Totales cambiados",
        "select/executed": "Selección cambiada",
        "read/executed": "Tabla consultada",
        "operation/executed": "Ejecutado",
        "operation/awaiting-approval": "Te espera",
        "operation/rejected": "Rechazado",
        "export/executed": "Exportado",
        "add/executed": "Fila añadida",
        "add/awaiting-approval": "Nueva fila pendiente de aprobación",
        "add/rejected": "Nueva fila rechazada",
        "delete/executed": "Filas eliminadas",
        "delete/awaiting-approval": "Eliminación pendiente de aprobación",
        "delete/partial": "Algunas filas eliminadas, otras conservadas",
        "delete/rejected": "Eliminación rechazada",
        "reorder/executed": "Filas movidas",
      } as Record<string, string>
    )[`${scope}/${status}`];
  },
  assistantReceiptTerms: ({ kind, terms, direction }) => {
    const parts = (terms ?? [])
      .map((term) => {
        if (!term.column) return term.value;
        if (!term.value) return term.column;
        return kind === "edit"
          ? `${term.column} establecido en ${term.value}`
          : `${term.column}: ${term.value}`;
      })
      .filter((part): part is string => Boolean(part));
    if (parts.length === 0) return undefined;
    const joined = parts.join(", ");
    if (!direction) return joined;
    return `${joined}, ${direction === "desc" ? "descendente" : "ascendente"}`;
  },
  assistantConnection: (status) =>
    ({
      idle: "Inactivo",
      connecting: "Conectando…",
      ready: "Listo",
      sending: "Trabajando…",
      "awaiting-approval": "Esperándote",
      "awaiting-user": "Esperándote",
      error: "Error",
      disconnected: "Sin conexión",
    })[status] ?? "Listo",
  assistantReceiptStatus: (status) => RECEIPT_STATUS[status] ?? status,
};
