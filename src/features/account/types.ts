/**
 * Jawaban `GET /api/v1/staff/aspirations/me`: siapa yang sedang masuk.
 *
 * Identitas dari token, peran/izin/OPD dari Nawasara, jabatan dari SIMAS.
 * Server dapat menambah kolom kapan saja; yang tidak dipakai di sini diabaikan.
 */
export type StaffMe = {
  sub: string | null;
  /** null untuk akun yang username-nya bukan NIP 18 digit (akun layanan, uji). */
  nip: string | null;
  name: string | null;
  email: string | null;

  /** Punya akun Nawasara DAN izin membuka laporan. */
  is_petugas: boolean;
  roles: string[];
  /** Hanya izin `aspirations.*`. Sumber kebenaran untuk menampilkan menu dan tombol. */
  permissions: string[];
  opd: { id: number; name: string } | null;
  /** all = lintas OPD, opd = satu OPD, none = belum tertaut OPD mana pun. */
  // `| string`: server dapat menambah nilai; yang tak dikenal diperlakukan
  // seperti 'none', bukan membuat halaman jatuh (AGENTS.md §5).
  scope: 'all' | 'opd' | 'none' | string;
  is_verifier: boolean;

  /** Informasi saja, BUKAN syarat akses. null bila SIMAS belum punya datanya. */
  simas: {
    nama: string | null;
    jabatan: string | null;
    jenis_jabatan: string | null;
    jenis_kepegawaian: string | null;
    skpd: string | null;
    unit: string | null;
    synced_at: string | null;
  } | null;
};
