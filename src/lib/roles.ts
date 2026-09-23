// Peran yang boleh memverifikasi laporan. Nama peran di Keycloak bisa berbeda
// antar realm — konfigurasikan lewat NEXT_PUBLIC_KABID_ROLES, dipisah koma.
//
// ⚠️ Nilai bawaan `"kabid"` adalah nama peran YANG SUDAH TERPASANG di realm,
// bukan pilihan penamaan panel ini. Jangan menginggriskannya sekadar demi
// keseragaman: begitu tidak lagi cocok, `canVerifyReports` mengembalikan false
// untuk semua orang dan seluruh verifikator kehilangan menunya tanpa galat.
//
// Komponen pemilihnya bernama `ValidatorSearch` — itu peran dalam alur, dan
// memang tidak selalu dipegang Kepala Bidang di setiap OPD.
const VERIFIER_ROLES = (process.env.NEXT_PUBLIC_KABID_ROLES ?? "kabid")
  .split(",")
  .map((role) => role.trim().toLowerCase())
  .filter(Boolean);

export function canVerifyReports(roles: string[] | undefined | null): boolean {
  if (!roles || roles.length === 0) return false;
  return roles.some((role) => VERIFIER_ROLES.includes(role.toLowerCase()));
}
