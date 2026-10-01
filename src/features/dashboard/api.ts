import { api } from "@/lib/api";
import { fetchReports } from "@/features/reports/api";
import type { DashboardData, ReportMapPoint } from "./types";
import type { ReportListItem } from "@/features/reports/types";

/**
 * Isi dashboard — satu panggilan, dihitung server.
 *
 * ⚠️ **Versi sebelumnya menghitungnya di sini**, dengan menarik seluruh laporan
 * lewat sampai 30 permintaan beruntun (`MAX_PAGES × PER_PAGE` = 3.000 baris
 * lengkap, termasuk `timeline`, `photos`, dan `location` yang tidak satu pun
 * dipakai menggambar ringkasan).
 *
 * Dengan 14 laporan itu belum terasa. Pada 3.000 laporan — sekitar setahun
 * operasi — dashboard berhenti dapat dibuka, dan yang lebih buruk: batas 30
 * halaman membuat angkanya **diam-diam salah** begitu terlampaui, tanpa
 * memberi tahu siapa pun.
 *
 * Seluruh agregasi itu dihapus saat server membuka endpoint ini. Yang tersisa
 * hanya menggambar.
 */
export async function fetchDashboard(
  token: string,
  period: string,
): Promise<DashboardData> {
  const res = await api.get<{ data: DashboardData }>(
    `/dashboard/summary?period=${encodeURIComponent(period)}`,
    { token },
  );

  return res.data;
}

/**
 * 🔢 Batas keras untuk pemanggilan lapis kedua ini.
 *
 * Endpoint ringkasan tidak mengirim koordinat (hanya jumlah per kecamatan),
 * jadi titik individual harus diambil dari daftar laporan. Tanpa batas,
 * ini berubah kembali menjadi pola 30 permintaan yang dulu dihapus — dan
 * diam-diam memotong titik, sehingga peta tampak lengkap padahal tidak.
 *
 * Batas 5 halaman × 100 = 500 laporan. Volume satu OPD dalam sebulan
 * umumnya jauh di bawah itu; kalau tembus, `truncated` menyatakannya
 * alih-alihDiam.
 */
const MAX_PAGES = 5;
const PER_PAGE = 100;

export type ReportPointResult = {
  points: ReportMapPoint[];
  /** Berapa laporan yang terambil, dan apakah ada yang terpotong. */
  scanned: number;
  truncated: boolean;
  /** Nama OPD pemilik laporan — untuk legenda peta. */
  opdName: string | null;
};

/**
 * Koordinat laporan milik OPD pemakai saja.
 *
 * 📌 Dipanggil dari **Server Component**, bukan dari peramban. Dua alasan:
 * token staf tidak pernah sampai ke browser (`AGENTS.md` §4), dan daftar
 * laporan tidak ikut terunduh ke perangkat petugas.
 *
 * Laporan tanpa koordinat (geocoding gagal) dilewati diam-diam — menaruh
 * titik di tengah peta lebih buruk daripada tidak menampilkannya, karena ia
 * menunjuk lokasi yang salah.
 */
export async function fetchOwnReportPoints(
  token: string,
  period: string,
): Promise<ReportPointResult> {
  const points: ReportMapPoint[] = [];
  const seen = new Set<string>();
  let scanned = 0;
  let truncated = false;
  let opdName: string | null = null;

  for (let page = 1; page <= MAX_PAGES; page++) {
    let res: Awaited<ReturnType<typeof fetchReports>>;
    try {
      res = await fetchReports(token, { page, per_page: PER_PAGE });
    } catch {
      // Peta individual adalah pelengkap — kegagalannya tidak boleh
      // menjatuhkan seluruh dashboard. Lapisan agregat tetap tampil.
      break;
    }

    const rows: ReportListItem[] = res.data ?? [];
    scanned += rows.length;

    for (const report of rows) {
      if (seen.has(report.code)) continue;
      seen.add(report.code);

      opdName ??= report.opd_name ?? null;

      // Hanya laporan pada periode yang sedang dipilih. Tanpa penyaringan
      // ini, peta akan menampilkan laporan tahun lalu di samping bulan ini —
      // dan membingungkan karena angka di kartu ringkasan tidak ikut berbulan
      // sama.
      if (!isInPeriod(report, period)) continue;

      const { latitude, longitude } = report.location ?? {};
      if (typeof latitude !== 'number' || typeof longitude !== 'number') continue;
      if (Number.isNaN(latitude) || Number.isNaN(longitude)) continue;
      if (latitude === 0 && longitude === 0) continue;

      points.push({ code: report.code, latitude, longitude });
    }

    const lastPage = res.meta?.last_page ?? 1;
    if (page >= lastPage) break;
    if (page === MAX_PAGES) truncated = true;
  }

  return { points, scanned, truncated, opdName };
}

/**
 * Apakah tanggal masuk laporan ada di dalam periode `YYYY-MM`.
 *
 * ⚠️ Tanpa jam. `sla.received_at` disimpan sebagai UTC, sedangkan periode
 * dipakai petugas dalam waktu lokal — membandingkan `2026-09-01` dengan
 * stempel `2026-08-31T17:00Z` akan memasukkan laporan awal September ke Agustus, atau sebaliknya.
 */
function isInPeriod(report: ReportListItem, period: string): boolean {
  const received = report.sla?.received_at;
  if (!received) return false;
  return received.slice(0, 7) === period;
}
