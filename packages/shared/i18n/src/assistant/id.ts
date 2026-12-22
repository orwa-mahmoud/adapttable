import type { AssistantLocaleLabels } from "../halves";

/** How this language names what became of one action. */
const RECEIPT_STATUS: Readonly<Record<string, string>> = {
  executed: "selesai",
  staged: "disiapkan",
  partial: "selesai sebagian",
  rejected: "ditolak",
  "awaiting-approval": "menunggu persetujuan",
  cancelled: "dibatalkan",
  stale: "kedaluwarsa",
  failed: "gagal",
};

/** How this language names the capabilities a reader is asked to confirm. */
const CAPABILITY: Readonly<Record<string, string>> = {
  "edit.cells": "mengedit sel",
  "rows.add": "menambah baris",
  "rows.delete": "menghapus baris",
  "rows.reorder": "mengurutkan ulang baris",
  "export.run": "mengekspor",
};

/**
 * Indonesian (`id`): the strings the assistant and its proposals draw.
 */
export const idAssistant: AssistantLocaleLabels = {
  proposalValueUnavailable: "Tidak tersedia",
  proposalSummary: ({ changes, rows }) => {
    const left =
      changes === 1
        ? "1 perubahan diusulkan"
        : "{c} perubahan diusulkan".replace("{c}", String(changes));
    if (rows <= 1) return left;
    return `${left} ${"di {r} baris".replace("{r}", String(rows))}`;
  },
  reviewAllProposals: (count) =>
    "Tinjau {c} perubahan".replace("{c}", String(count)),
  backToConversation: "Kembali ke percakapan",
  approveAllProposals: "Setujui semua",
  approveRemainingProposals: "Setujui sisanya",
  rejectAllProposals: "Tolak semua",
  rejectRemainingProposals: "Tolak sisanya",
  alwaysAllowProposal: "Selalu izinkan",
  proposalTally: ({ pending, approved, rejected }) =>
    "{a} disetujui · {j} ditolak · {p} menunggu"
      .replace("{a}", String(approved))
      .replace("{j}", String(rejected))
      .replace("{p}", String(pending)),
  approvalWaitingElsewhere: "Ada perubahan yang menunggu keputusan Anda.",
  proposalChange: ({ row, column, before, after }) => {
    const field = column ? `${row} · ${column}` : row;
    if (before === undefined && after === undefined) return field;
    return `${field}: ${before ?? "—"} → ${after ?? "—"}`;
  },
  assistantTitle: "Asisten tabel",
  assistantOpen: "Tanyakan pada AI",
  assistantClose: "Tutup",
  assistantSettings: "Pengaturan asisten",
  assistantEmpty: "Apa yang ingin Anda lakukan dengan tabel ini?",
  assistantPlaceholder: "Tanyakan tentang tabel ini…",
  assistantSend: "Kirim",
  assistantStop: "Hentikan",
  assistantVoiceStart: "Dikte",
  assistantVoiceStop: "Hentikan dikte",
  assistantVoiceListening: "Mendengarkan",
  assistantVoiceMessage: "Pesan suara",
  assistantVoiceLanguage: "Bahasa dikte",
  assistantYou: "Anda",
  assistantSpeaker: "Asisten",
  assistantNewMessages: "Pesan baru",
  assistantUnavailable: "Asisten tidak terhubung.",
  assistantDetached: "Koneksi terputus. Pekerjaan mungkin masih berjalan.",
  assistantRejoin: "Lanjutkan",
  assistantProgress: (done, total) =>
    total === undefined
      ? `${String(done)} selesai`
      : `${String(done)} dari ${String(total)}`,
  assistantBackToTable: "Kembali ke tabel",
  assistantDetail: "Detail",
  assistantSaveInTable: "Simpan di tabel agar perubahan ini tetap tersimpan.",
  assistantUndo: "Urungkan",
  assistantUnresolved: (code) =>
    (
      ({
        "continuation-exhausted":
          "Itu membutuhkan lebih banyak langkah daripada yang diizinkan satu giliran. Minta sebagiannya.",
        "continuation-limit":
          "Itu membutuhkan lebih banyak langkah daripada yang diizinkan satu giliran. Minta sebagiannya.",
        "resume-limit":
          "Itu membutuhkan lebih banyak langkah daripada yang diizinkan satu giliran. Minta sebagiannya.",
        "discovery-exhausted": "Asisten tidak tahu cara melakukannya di sini.",
        "repeated-plan": "Asisten meminta hal yang sama dua kali dan berhenti.",
        "question-unanswered": "Itu butuh jawaban Anda untuk diselesaikan.",
        "approval-unavailable":
          "Itu butuh persetujuan dan tidak ada tempat memintanya.",
        "interrupt-unsupported":
          "Asisten meminta sesuatu yang tidak dapat dilakukan tabel ini.",
        "output-denied": "Sebagian dari itu tidak diizinkan dijalankan.",
        "not-run": "Itu tidak dijalankan.",
      }) as Record<string, string>
    )[code],
  assistantUndoBlocked: (code) =>
    (
      ({
        "table-moved": "Tabel telah berubah sejak saat itu.",
        "cannot-restore": "Sebagian dari ini tidak dapat dikembalikan.",
      }) as Record<string, string>
    )[code],
  assistantAnswerLabel: "Jawaban Anda",
  assistantAnswerPlaceholder: "Tulis jawaban",
  assistantAnswerSend: "Balas",
  assistantAlwaysAllowedTitle: "Tidak ditanyakan lagi untuk",
  assistantAlwaysAllowedRevoke: (capability) =>
    `Tanyakan lagi untuk ${CAPABILITY[capability] ?? capability}`,
  assistantCapabilityName: (capability) => CAPABILITY[capability],
  assistantActions: (count) =>
    count === 1 ? "1 tindakan" : `${String(count)} tindakan`,
  assistantActionsTitle: "Yang berubah di giliran ini",
  assistantUndoAll: "Urungkan semua",
  assistantExamples: "Pintasan",
  assistantReceiptChange: ({ before, after }) =>
    `Diubah dari ${before} menjadi ${after}`,
  assistantReceiptProposed: ({ before, after }) =>
    `Diusulkan: dari ${before} menjadi ${after}`,
  assistantReceiptAction: ({ kind, status, cleared }) => {
    if (!kind) return undefined;
    const scope = cleared ? `${kind}-cleared` : kind;
    return (
      {
        "filter/executed": "Filter diterapkan",
        "filter/staged": "Filter disiapkan",
        "sort/executed": "Diurutkan",
        "group/executed": "Dikelompokkan",
        "pin/executed": "Kolom disematkan",
        "edit/executed": "Disimpan",
        "edit/staged": "Edit disiapkan, belum disimpan",
        "edit/awaiting-approval": "Edit menunggu persetujuan",
        "edit/partial": "Sebagian edit tersimpan, sebagian ditolak",
        "edit/rejected": "Edit ditolak",
        "filter-cleared/executed": "Filter dihapus",
        "sort-cleared/executed": "Pengurutan dihapus",
        "search/executed": "Pencarian diterapkan",
        "search-cleared/executed": "Pencarian dihapus",
        "group-cleared/executed": "Pengelompokan dihapus",
        "pin-cleared/executed": "Sematan kolom dilepas",
        "pinRow/executed": "Baris disematkan",
        "pinRow-cleared/executed": "Sematan baris dilepas",
        "page/executed": "Halaman diganti",
        "aggregate/executed": "Total diubah",
        "select/executed": "Pilihan diubah",
        "read/executed": "Tabel diperiksa",
        "operation/executed": "Dijalankan",
        "operation/awaiting-approval": "Menunggu Anda",
        "operation/rejected": "Ditolak",
        "export/executed": "Diekspor",
        "add/executed": "Baris ditambahkan",
        "add/awaiting-approval": "Baris baru menunggu persetujuan",
        "add/rejected": "Baris baru ditolak",
        "delete/executed": "Baris dihapus",
        "delete/awaiting-approval": "Penghapusan menunggu persetujuan",
        "delete/partial": "Sebagian baris dihapus, sebagian dipertahankan",
        "delete/rejected": "Penghapusan ditolak",
        "reorder/executed": "Baris dipindahkan",
      } as Record<string, string>
    )[`${scope}/${status}`];
  },
  assistantReceiptTerms: ({ kind, terms, direction }) => {
    const parts = (terms ?? [])
      .map((term) => {
        if (!term.column) return term.value;
        if (!term.value) return term.column;
        return kind === "edit"
          ? `${term.column} diatur ke ${term.value}`
          : `${term.column}: ${term.value}`;
      })
      .filter((part): part is string => Boolean(part));
    if (parts.length === 0) return undefined;
    const joined = parts.join(", ");
    if (!direction) return joined;
    return `${joined}, ${direction === "desc" ? "menurun" : "menaik"}`;
  },
  assistantConnection: (status) =>
    ({
      idle: "Siaga",
      connecting: "Menyambung…",
      ready: "Siap",
      sending: "Memproses…",
      "awaiting-approval": "Menunggu Anda",
      "awaiting-user": "Menunggu Anda",
      error: "Kesalahan",
      disconnected: "Tidak terhubung",
    })[status] ?? "Siap",
  assistantReceiptStatus: (status) => RECEIPT_STATUS[status] ?? status,
};
