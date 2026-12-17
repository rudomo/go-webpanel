// Bentuk jawaban `GET /staff/aspirations/dashboard/summary?period=YYYY-MM`.
//
// ⚠️ Disalin dari `DashboardSummary::build()` di server, bukan ditebak. Panel
// sempat menghitung seluruh angka ini sendiri dengan menarik 30 halaman
// laporan; sejak endpointnya ada, panel hanya menggambar apa yang dikirim.

export type DashboardSummary = {
  total: number;
  /** Laporan yang sudah diteruskan ke dinas ini tetapi belum mulai ditangani. */
  dispatched?: number;
  /**
   * ⚠️ Di backend `summary.in_progress` menghitung `OPEN_STATUSES` (gabungan
   * beberapa status), bukan status `in_progress` saja. Panel menimpanya dengan
   * hitungan `fetchStatusCount()`.
   */
  in_progress: number;
  /** Laporan menunggu verifikasi Kabid — dihitung panel (`fetchStatusCount`). */
  awaiting_verification?: number;
  resolved: number;
  /**
   * ⚠️ Nilai server hanya mengecek batas respons & batas selesai pada
   * `OPEN_STATUSES`. Panel menambah laporan `awaiting_verification` yang lewat
   * batas verifikasi (`fetchOverdueVerificationCount`) dan laporan `rejected`
   * yang telat (`fetchOverdueRejectedCount`) agar kartu "Lewat Batas Waktu"
   * mencakup semua status kecuali `resolved`.
   */
  overdue: number;
  average_rating: number | null;

  // Perubahan dibanding periode sebelumnya, persen.
  //
  // ⚠️ `null` berarti TIDAK ADA PEMBANDINGNYA — periode sebelumnya kosong.
  // Berbeda dari `0`, yang berarti "tidak berubah". Menampilkan "0%" untuk
  // keduanya menyembunyikan bulan pertama sebuah OPD memakai panel ini.
  total_change_pct: number | null;
};

export type CategoryIssue = {
  category: string;
  count: number;
};

export type DailyTrendPoint = {
  date: string; // YYYY-MM-DD
  incoming: number;
  resolved: number;
};

/**
 * Sebaran laporan per kecamatan.
 *
 * 📌 **Agregat, bukan titik laporan satu per satu.** Server sengaja hanya
 * mengirim jumlah per kecamatan. Alasannya ada di
 * `docs/ARCHITECTURE.md` dan tidak berubah: koordinat kejadian warga adalah
 * data pribadi, dan dashboard ini dibaca Inspektorat **dan** seluruh OPD —
 * seribu titik di satu peta tidak memberi tahu apa pun selain "banyak".
 *
 * `district_name` boleh null bila kode kecamatannya belum ada di master
 * wilayah — panel menuliskannya apa adanya, tidak menebak.
 */
export type DashboardMapPoint = {
  district_code: string;
  district_name: string | null;
  total: number;
};

/**
 * Satu laporan pada koordinatnya sendiri.
 *
 * 📌 Dipakai **hanya untuk laporan milik OPD pemakai** — layer kedua di
 * atas peta agregat. Lapisan ini tidak dikirim ke client untuk OPD lain: peta
 * individual adalah informasi lokasi, bukan angka, dan tidak boleh berputar
 * dari satu OPD ke OPD lain.
 *
 * Bentuknya sengaja minimum — `code` untuk tautan ke detail, dan tidak ada
 * judul. Memasukkan isi laporan ke dalam tooltip akan menjadikannya ringkasan
 * kasus warga pada titik yang bisa dilihat siapa pun yang punya akun.
 */
export type ReportMapPoint = {
  code: string;
  latitude: number;
  longitude: number;
};

/**
 * Laporan yang paling menuntut perhatian sekarang.
 *
 * ⚠️ **Tidak ikut disaring periode**, dan itu disengaja di server: laporan
 * telat dari bulan lalu tetap telat hari ini, dan menyembunyikannya karena
 * periodenya berganti adalah cara paling halus untuk melupakannya.
 */
export type AttentionItem = {
  code: string;
  title: string | null;
  overdue_days: number;
};

/** Seluruh isi dashboard dalam satu jawaban. */
export type DashboardData = {
  total: number;
  total_change_pct: number | null;
  // ⚠️ Panel menghitung kartu "Laporan Masuk" sendiri (lihat
  // fetchStatusCount): field ini belum ada di HEAD backend, dan bila
  // kelak dikirim, nilainya tidak disaring periode.
  dispatched?: number;
  in_progress: number;
  overdue: number;
  resolved: number;
  average_rating: number | null;
  daily_trend: DailyTrendPoint[];
  top_categories: CategoryIssue[];
  map_points: DashboardMapPoint[];
  attention: AttentionItem[];
};
