// Klik menu "Laporan Warga" harus menutup panel detail, walaupun petugas
// sedang berada di rute /reports. Next.js mempertahankan state Client Component
// saat navigasi ke rute yang sama, jadi perpindahan halaman saja tidak cukup
// untuk mengosongkan pilihan laporan.
const RESET_EVENT = 'reports:reset-selection';

export function resetReportSelection() {
  window.dispatchEvent(new Event(RESET_EVENT));
}

export function onReportSelectionReset(callback: () => void) {
  window.addEventListener(RESET_EVENT, callback);
  return () => window.removeEventListener(RESET_EVENT, callback);
}
