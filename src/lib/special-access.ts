// Akses khusus berbasis role: Superadmin dan Executive.
// Role berasal dari GET /me (lihat go-access.ts), bukan dari klaim JWT.
// Daftar role tiap area dibaca saat runtime dari env, dipisah koma.

export type SpecialRole = "superadmin" | "executive";

export const SPECIAL_HOME: Record<SpecialRole, string> = {
  superadmin: "/superadmin",
  executive: "/executive",
};

function parseRoleList(value: string | undefined): string[] {
  return (value ?? "")
    .split(",")
    .map((role) => role.trim().toLowerCase())
    .filter(Boolean);
}

// Urutan penting: peran pertama menentukan halaman awal.
// Env kosong = tidak ada yang mendapat area tersebut.
export function getSpecialRoles(accountRoles: unknown): SpecialRole[] {
  if (!Array.isArray(accountRoles)) return [];

  const owned = accountRoles
    .filter((role): role is string => typeof role === "string")
    .map((role) => role.trim().toLowerCase());
  const has = (allowed: string | undefined) =>
    parseRoleList(allowed).some((role) => owned.includes(role));

  const roles: SpecialRole[] = [];
  if (has(process.env.GO_SUPERADMIN_ROLES)) roles.push("superadmin");
  if (has(process.env.GO_EXECUTIVE_ROLES)) roles.push("executive");
  return roles;
}

// Proxy menitipkan hasilnya ke Server Component lewat header upstream ini.
export const SPECIAL_ROLES_HEADER = "x-go-panel-special-roles";

export function parseSpecialRolesHeader(value: string | null): SpecialRole[] {
  return (value ?? "")
    .split(",")
    .filter((role): role is SpecialRole => role === "superadmin" || role === "executive");
}

export function getSpecialArea(pathname: string): SpecialRole | undefined {
  return (Object.keys(SPECIAL_HOME) as SpecialRole[]).find(
    (role) =>
      pathname === SPECIAL_HOME[role] || pathname.startsWith(`${SPECIAL_HOME[role]}/`),
  );
}