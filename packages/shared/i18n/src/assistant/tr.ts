import type { AssistantLocaleLabels } from "../halves";

/** How this language names what became of one action. */
const RECEIPT_STATUS: Readonly<Record<string, string>> = {
  executed: "tamamlandı",
  staged: "hazırlandı",
  partial: "kısmen tamam",
  rejected: "reddedildi",
  "awaiting-approval": "sizi bekliyor",
  cancelled: "iptal edildi",
  stale: "güncel değil",
  failed: "başarısız",
};

/** How this language names the capabilities a reader is asked to confirm. */
const CAPABILITY: Readonly<Record<string, string>> = {
  "edit.cells": "hücre düzenleme",
  "rows.add": "satır ekleme",
  "rows.delete": "satır silme",
  "rows.reorder": "satır sıralama",
  "export.run": "dışa aktarma",
};

/**
 * Turkish (`tr`): the strings the assistant and its proposals draw.
 */
export const trAssistant: AssistantLocaleLabels = {
  proposalValueUnavailable: "Kullanılamıyor",
  proposalSummary: ({ changes, rows }) => {
    const left =
      changes === 1
        ? "1 önerilen değişiklik"
        : "{c} önerilen değişiklik".replace("{c}", String(changes));
    if (rows <= 1) return left;
    return `${left} ${"{r} satırda".replace("{r}", String(rows))}`;
  },
  reviewAllProposals: (count) =>
    "{c} değişikliğin tümünü incele".replace("{c}", String(count)),
  backToConversation: "Sohbete dön",
  approveAllProposals: "Tümünü onayla",
  approveRemainingProposals: "Kalanları onayla",
  rejectAllProposals: "Tümünü reddet",
  rejectRemainingProposals: "Kalanları reddet",
  alwaysAllowProposal: "Her zaman izin ver",
  proposalTally: ({ pending, approved, rejected }) =>
    "{a} onaylandı · {j} reddedildi · {p} kaldı"
      .replace("{a}", String(approved))
      .replace("{j}", String(rejected))
      .replace("{p}", String(pending)),
  approvalWaitingElsewhere: "Bir değişiklik kararınızı bekliyor.",
  proposalChange: ({ row, column, before, after }) => {
    const field = column ? `${row} · ${column}` : row;
    if (before === undefined && after === undefined) return field;
    return `${field}: ${before ?? "—"} → ${after ?? "—"}`;
  },
  assistantTitle: "Tablo asistanı",
  assistantOpen: "Yapay zekâya sor",
  assistantClose: "Kapat",
  assistantSettings: "Asistan ayarları",
  assistantEmpty: "Bu tabloyla ne yapmak istersiniz?",
  assistantPlaceholder: "Bu tablo hakkında sorun…",
  assistantSend: "Gönder",
  assistantStop: "Durdur",
  assistantVoiceStart: "Dikte et",
  assistantVoiceStop: "Diktesi durdur",
  assistantVoiceListening: "Dinleniyor",
  assistantVoiceMessage: "Sesli mesaj",
  assistantVoiceLanguage: "Dikte dili",
  assistantYou: "Siz",
  assistantSpeaker: "Asistan",
  assistantNewMessages: "Yeni iletiler",
  assistantUnavailable: "Asistan bağlı değil.",
  assistantDetached: "Bağlantı koptu. İş hâlâ sürüyor olabilir.",
  assistantRejoin: "Yeniden bağlan",
  assistantProgress: (done, total) =>
    total === undefined
      ? `${String(done)} tamamlandı`
      : `${String(total)} içinden ${String(done)}`,
  assistantBackToTable: "Tabloya dön",
  assistantDetail: "Ayrıntılar",
  assistantSaveInTable: "Bu değişikliği korumak için tabloda kaydedin.",
  assistantUndo: "Geri al",
  assistantUnresolved: (code) =>
    (
      ({
        "continuation-exhausted":
          "Bu, bir turun izin verdiğinden fazla adım gerektiriyor. Bir kısmını isteyin.",
        "continuation-limit":
          "Bu, bir turun izin verdiğinden fazla adım gerektiriyor. Bir kısmını isteyin.",
        "resume-limit":
          "Bu, bir turun izin verdiğinden fazla adım gerektiriyor. Bir kısmını isteyin.",
        "discovery-exhausted": "Asistan bunu burada nasıl yapacağını çözemedi.",
        "repeated-plan": "Asistan aynı şeyi iki kez istedi ve durdu.",
        "question-unanswered": "Bitmesi için sizden bir yanıt gerekiyor.",
        "approval-unavailable": "Onay gerekiyor ve soracak bir yer yok.",
        "interrupt-unsupported":
          "Asistan bu tablonun yapamayacağı bir şey istedi.",
        "output-denied": "Bunun bir kısmının çalışmasına izin verilmedi.",
        "not-run": "Bu çalışmadı.",
      }) as Record<string, string>
    )[code],
  assistantUndoBlocked: (code) =>
    (
      ({
        "table-moved": "Bu çalıştıktan sonra tablo değişti.",
        "cannot-restore": "Bunun bir kısmı geri alınamaz.",
      }) as Record<string, string>
    )[code],
  assistantAnswerLabel: "Yanıtınız",
  assistantAnswerPlaceholder: "Bir yanıt yazın",
  assistantAnswerSend: "Yanıtla",
  assistantAlwaysAllowedTitle: "Artık sorulmayanlar",
  assistantAlwaysAllowedRevoke: (capability) =>
    `${CAPABILITY[capability] ?? capability} için yeniden sor`,
  assistantCapabilityName: (capability) => CAPABILITY[capability],
  assistantActions: (count) =>
    count === 1 ? "1 işlem" : `${String(count)} işlem`,
  assistantActionsTitle: "Bu turda değişenler",
  assistantUndoAll: "Tümünü geri al",
  assistantExamples: "Kısayollar",
  assistantReceiptChange: ({ before, after }) =>
    `${before} değerinden ${after} değerine değiştirildi`,
  assistantReceiptProposed: ({ before, after }) =>
    `Önerilen: ${before} değerinden ${after} değerine`,
  assistantReceiptAction: ({ kind, status, cleared }) => {
    if (!kind) return undefined;
    const scope = cleared ? `${kind}-cleared` : kind;
    return (
      {
        "filter/executed": "Filtre uygulandı",
        "filter/staged": "Filtre hazırlandı",
        "sort/executed": "Sıralandı",
        "group/executed": "Gruplandı",
        "pin/executed": "Sütun sabitlendi",
        "edit/executed": "Kaydedildi",
        "edit/staged": "Düzenleme hazırlandı — kaydedilmedi",
        "edit/awaiting-approval": "Düzenleme onay bekliyor",
        "edit/partial": "Bazı düzenlemeler kaydedildi, bazıları reddedildi",
        "edit/rejected": "Düzenleme reddedildi",
        "filter-cleared/executed": "Filtreler temizlendi",
        "sort-cleared/executed": "Sıralama kaldırıldı",
        "search/executed": "Arandı",
        "search-cleared/executed": "Arama temizlendi",
        "group-cleared/executed": "Gruplama kaldırıldı",
        "pin-cleared/executed": "Sütun sabitlemesi kaldırıldı",
        "pinRow/executed": "Satır sabitlendi",
        "pinRow-cleared/executed": "Satır sabitlemesi kaldırıldı",
        "page/executed": "Sayfa değişti",
        "aggregate/executed": "Toplamlar değişti",
        "select/executed": "Seçim değişti",
        "read/executed": "Tablo okundu",
        "operation/executed": "Çalıştırıldı",
        "operation/awaiting-approval": "Sizi bekliyor",
        "operation/rejected": "Reddedildi",
        "export/executed": "Dışa aktarıldı",
        "add/executed": "Satır eklendi",
        "add/awaiting-approval": "Yeni satır onay bekliyor",
        "add/rejected": "Yeni satır reddedildi",
        "delete/executed": "Satırlar silindi",
        "delete/awaiting-approval": "Silme onay bekliyor",
        "delete/partial": "Bazı satırlar silindi, bazıları korundu",
        "delete/rejected": "Silme reddedildi",
        "reorder/executed": "Satırlar taşındı",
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
    return `${joined}, ${direction === "desc" ? "azalan" : "artan"}`;
  },
  assistantConnection: (status) =>
    ({
      idle: "Boşta",
      connecting: "Bağlanıyor…",
      ready: "Hazır",
      sending: "Çalışıyor…",
      "awaiting-approval": "Sizi bekliyor",
      "awaiting-user": "Sizi bekliyor",
      error: "Hata",
      disconnected: "Bağlı değil",
    })[status] ?? "Hazır",
  assistantReceiptStatus: (status) => RECEIPT_STATUS[status] ?? status,
};
