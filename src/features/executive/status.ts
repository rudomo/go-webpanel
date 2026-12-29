import type { OpenStatus } from "./types";

// Urutan mengikuti alur penanganan. `submitted` belum sampai ke PD mana pun,
// jadi tidak boleh digabung ke "Laporan Masuk".
export const OPEN_STATUSES: { key: OpenStatus; label: string; color: string }[] = [
  { key: "submitted", label: "Menunggu Diteruskan", color: "var(--exec-submitted)" },
  { key: "dispatched", label: "Laporan Masuk", color: "var(--exec-dispatched)" },
  { key: "in_progress", label: "Sedang Ditangani", color: "var(--exec-progress)" },
  { key: "awaiting_verification", label: "Menunggu Pemeriksaan", color: "var(--exec-verification)" },
];
