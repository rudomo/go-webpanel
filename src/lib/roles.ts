// Peran yang boleh memverifikasi laporan (Kabid). Nama peran di Keycloak
// bisa berbeda antar realm — konfigurasikan lewat NEXT_PUBLIC_KABID_ROLES,
// dipisah koma. Nilai bawaan mengikuti penamaan umum.
const VERIFIER_ROLES = (process.env.NEXT_PUBLIC_KABID_ROLES ?? "kabid")
  .split(",")
  .map((role) => role.trim().toLowerCase())
  .filter(Boolean);

export function canVerifyReports(roles: string[] | undefined | null): boolean {
  if (!roles || roles.length === 0) return false;
  return roles.some((role) => VERIFIER_ROLES.includes(role.toLowerCase()));
}
