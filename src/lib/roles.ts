// Peran yang boleh memverifikasi laporan. Nama peran di Keycloak bisa berbeda
// antar realm — konfigurasikan lewat KABID_ROLES, dipisah koma.
//
// ⚠️ Sengaja TANPA prefiks `NEXT_PUBLIC_`, dan itu bukan kelalaian. Fungsi ini
// kini hanya cadangan — panel memakai izin `/me`, bukan peran JWT — tetapi bila
// dipakai lagi tetap harus dari Server Component, bukan client. Prefiks
// `NEXT_PUBLIC_` membuat Next.js meng-inline nilainya ke bundle saat build, yang
// berarti nilai realm produksi ikut ter-bake ke dalam image dan mustahil diubah
// di server. Tanpa prefiks itu, nilainya dibaca dari `process.env` saat runtime.
//
// ⚠️ Nilai bawaan `"kabid"` adalah nama peran YANG SUDAH TERPASANG di realm,
// bukan pilihan penamaan panel ini. Jangan menginggriskannya sekadar demi
// keseragaman: begitu tidak lagi cocok, `canVerifyReports` mengembalikan false
// untuk semua orang tanpa pesan galat.
//
// ⚠️ Jangan pernah mengirim nilai ini sebagai build arg docker: ia akan ikut
// ter-inline ke image. Ia milik runtime, bukan build.
//
// Komponen pemilihnya bernama `ValidatorSearch` — itu peran dalam alur, dan
// memang tidak selalu dipegang Kepala Bidang di setiap OPD.
const VERIFIER_ROLES = (process.env.KABID_ROLES ?? "kabid")
  .split(",")
  .map((role) => role.trim().toLowerCase())
  .filter(Boolean);

export function canVerifyReports(roles: string[] | undefined | null): boolean {
  if (!roles || roles.length === 0) return false;
  return roles.some((role) => VERIFIER_ROLES.includes(role.toLowerCase()));
}
