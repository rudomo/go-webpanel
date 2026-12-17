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

export type StatusCountResult = {
  /** `null` berarti gagal dihitung (mis. tanpa izin `aspirations.report.view`). */
  count: number | null;
  /** `true` bila pemindaian terpotong — angka tampil kurang dari seharusnya. */
  truncated: boolean;
};

/**
 * Batas halaman pemindaian kartu status untuk periode tertentu.
 *
 * Backend memaginasi `GET /reports` 25 baris per halaman dan mengabaikan
 * `per_page`, jadi 20 halaman = 500 laporan per status. Antrean status
 * (dispatched, in_progress, awaiting_verification) umumnya kecil; bila tembus
 * batas, `truncated` menyatakannya alih-alih diam-diam salah.
 */
const STATUS_MAX_PAGES = 20;

/**
 * Jumlah laporan berstatus tertentu milik OPD pemakai.
 *
 * 📌 Dipakai untuk kartu status (Laporan Masuk, Sedang Ditangani, Menunggu
 * Pemeriksaan) dan sengaja tidak mengandalkan `GET /dashboard/summary`:
 * `summary.dispatched` belum ada di HEAD backend dan tidak disaring periode,
 * sedangkan `summary.in_progress` di backend menghitung `OPEN_STATUSES`
 * (gabungan beberapa status), bukan status `in_progress` saja. Penyaringan OPD
 * tetap dikerjakan server lewat global scope `ScopedToOpd` pada `GET /reports`.
 *
 * `period === 'all'` cukup membaca `meta.total` — akurat dalam satu panggilan.
 * Periode tertentu harus memindai daftar dan mencocokkan `received_at`,
 * karena endpoint daftar belum punya filter tanggal.
 */
export async function fetchStatusCount(
  token: string,
  status: string,
  period: string,
): Promise<StatusCountResult> {
  if (period === "all") {
    try {
      const res = await fetchReports(token, { status, page: 1 });
      const total = res.meta?.total;
      return {
        count: typeof total === "number" ? total : null,
        truncated: false,
      };
    } catch {
      return { count: null, truncated: false };
    }
  }

  return scanStatusReports(token, status, period, () => true);
}

/**
 * Pindai daftar laporan satu status per halaman, hitung yang masuk periode
 * dan memenuhi `match`. Kegagalan tidak melempar — kartu tampil 0.
 */
async function scanStatusReports(
  token: string,
  status: string,
  period: string,
  match: (report: ReportListItem) => boolean,
): Promise<StatusCountResult> {
  let count = 0;
  let truncated = false;
  try {
    for (let page = 1; page <= STATUS_MAX_PAGES; page++) {
      const res = await fetchReports(token, { status, page });
      for (const report of res.data ?? []) {
        if (isInPeriod(report, period) && match(report)) count += 1;
      }

      const lastPage = res.meta?.last_page ?? 1;
      if (page >= lastPage) break;
      if (page === STATUS_MAX_PAGES) truncated = true;
    }
  } catch {
    // Kartu pelengkap — kegagalan tidak boleh menjatuhkan dashboard.
    return { count: null, truncated: false };
  }

  return { count, truncated };
}

/**
 * Laporan `rejected` yang melewati batas waktu — pelengkap `summary.overdue`.
 *
 * `summary.overdue` dari backend memakai `scopeOverdue()` yang hanya menghitung
 * `OPEN_STATUSES`, jadi laporan `rejected` tidak pernah masuk. Kartu "Lewat
 * Batas Waktu" menghitung semua status kecuali `resolved`, sehingga status
 * `rejected` perlu dihitung sendiri dari flag SLA yang sudah dihitung server
 * (`response_overdue` / `resolution_overdue` — definisinya sama dengan scope).
 */
export async function fetchOverdueRejectedCount(
  token: string,
  period: string,
): Promise<StatusCountResult> {
  return scanStatusReports(token, "rejected", period, (report) =>
    Boolean(report.sla?.response_overdue || report.sla?.resolution_overdue),
  );
}

/**
 * Laporan `awaiting_verification` yang melewati batas VERIFIKASI.
 *
 * `summary.overdue` hanya mengecek `response_due_at` dan `sla_due_at`; keduanya
 * sudah terlewati/berhenti saat laporan diserahkan ke Kabid
 * (`resolution_submitted_at` terisi). Keterlambatan Kabid diukur lewat
 * `verification_due_at` dan flag `sla.verification_overdue` — tanpa tambahan
 * ini, kartu "Lewat Batas Waktu" tidak pernah menghitung laporan yang
 * menggantung di meja verifikasi, padahal tab Laporan Warga menandainya
 * "telat".
 */
export async function fetchOverdueVerificationCount(
  token: string,
  period: string,
): Promise<StatusCountResult> {
  return scanStatusReports(token, "awaiting_verification", period, (report) =>
    Boolean(report.sla?.verification_overdue),
  );
}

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
  // "Semua Periode" tidak menyaring tanggal — tanpa cabang ini semua
  // pemindaian yang memakai isInPeriod (kartu status bulanan, overdue
  // verifikasi/rejected, titik peta OPD) selalu menghasilkan 0 untuk "all".
  if (period === "all") return true;
  const received = report.sla?.received_at;
  if (!received) return false;
  return received.slice(0, 7) === period;
}
