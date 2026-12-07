// Pencocokan jabatan SIMAS dengan daftar izin di environment.
//
// Dipakai untuk memilih calon pemeriksa laporan. Berbeda dari gerbang akses
// (`GO_ALLOWED_JABATAN` di `go-access.ts`, yang menuntut kesamaan persis),
// nama jabatan SIMAS biasanya panjang: "KEPALA BIDANG APLIKASI DAN
// INFORMATIKA". Karena itu pencocokan di sini memakai AWALAN, bukan
// kesamaan — "Kepala Bidang" tetap menemukan jabatan lengkapnya.
//
// ⚠️ Jangan menyamakan aturan ini dengan gerbang akses. Gerbang akses
// sengaja ketat; daftar pilihan boleh lebih longgar karena server tetap
// menolak calon yang tidak berhak saat laporan diserahkan.

/** Urai daftar jabatan dari env (dipisah koma) menjadi awalan huruf kecil. */
export function parseJabatanList(raw: string | undefined): string[] {
  return (raw ?? "")
    .split(",")
    .map((item) => item.trim().toLowerCase())
    .filter(Boolean);
}

/** Cocok bila jabatan diawali salah satu awalan yang diizinkan. */
export function matchesJabatan(
  jabatan: unknown,
  allowed: string[],
): boolean {
  if (allowed.length === 0 || typeof jabatan !== "string") return false;
  const text = jabatan.trim().toLowerCase();
  return text.length > 0 && allowed.some((prefix) => text.startsWith(prefix));
}
