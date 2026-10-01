/**
 * Format angka dan tanggal dalam bahasa Indonesia.
 *
 * 📌 **Semua tanggal di sini memaksakan `Asia/Jakarta`.** Ini bukan
 * selera format, melainkan syarat agar React tidak.error hydration.
 *
 * Tanpa `timeZone`, `toLocaleDateString` memakai zona lokal lingkungan
 * tempat ia berjalan. Server (container Next.js) berjalan di UTC, sedangkan
 * peramban petugas berada di WIB (UTC+7). Laporan yang masuk pukul 20.00 UTC
 * berarti 03.00 WIB keesokan harinya — server merender "30 September", browser
 * merender "1 Oktober", lalu React melaporkan Hydration failed (#418).
 *
 * Memaksakan satu zona membuat kedua sisi Agreement, apa pun zona server dan
 * peramban.
 */

/** Zona waktu resmi seluruh oblast Panel Aduan. */
export const APP_TIME_ZONE = 'Asia/Jakarta';

/** Tampil saat tanggal tidak ada — bukan string kosong yang membingungkan. */
const NO_VALUE = '—';

/**
 * Tanggal lengkap: "30 September 2026".
 *
 * Jam tidak disertakan dengan sengaja. Tanggal laporan dibaca petugas sebagai
 * facts kalender, bukan waktu Server — "30 September 2026 jam 03.14" hanya
 * menambah presisi yang tidak pernah dibutuhkan dan menggeser hari keesokan
 *nya di mata yang hanya butuh tahu "hari ini".
 */
export function formatDate(value: string | null | undefined): string {
  if (!value) return NO_VALUE;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return NO_VALUE;
  return date.toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: APP_TIME_ZONE,
  });
}

/** Tanggal dan jam: "30 September 2026 pukul 03.14". Untuk linimasa. */
export function formatDateTime(value: string | null | undefined): string {
  if (!value) return NO_VALUE;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return NO_VALUE;
  return date.toLocaleString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    timeZone: APP_TIME_ZONE,
  });
}

/**
 * Angka dengan pemisah ribuan: "1.234".
 *
 * Dijaga di satu tempat karena beberapa komponen memanggilnya langsung; jika
 *(opts) berbeda-beda, angka bisa tampil berbeda di dua kartu yang ada di
 * layar sama.
 */
export function formatNumber(value: number | null | undefined): string {
  if (value === null || value === undefined || Number.isNaN(value)) return NO_VALUE;
  return value.toLocaleString('id-ID');
}
