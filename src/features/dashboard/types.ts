// Bentuk jawaban `GET /staff/aspirations/dashboard/summary?period=YYYY-MM`.
//
// ⚠️ Disalin dari `DashboardSummary::build()` di server, bukan ditebak. Panel
// sempat menghitung seluruh angka ini sendiri dengan menarik 30 halaman
// laporan; sejak endpointnya ada, panel hanya menggambar apa yang dikirim.

export type DashboardSummary = {
  total: number;
  in_progress: number;
  resolved: number;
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
 * ⚠️ **Agregat, bukan titik laporan satu per satu.** Versi pertama panel
 * menggambar setiap laporan pada koordinatnya sendiri, lengkap dengan judul dan
 * tautan detail. Itu keliru dua kali: laporan warga memuat titik kejadian yang
 * tidak boleh disebar, dan seribu penanda di satu peta tidak memberi tahu apa
 * pun selain "banyak".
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
  in_progress: number;
  overdue: number;
  resolved: number;
  average_rating: number | null;
  daily_trend: DailyTrendPoint[];
  top_categories: CategoryIssue[];
  map_points: DashboardMapPoint[];
  attention: AttentionItem[];
};
