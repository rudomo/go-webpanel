// Akses khusus berbasis NIP: Superadmin dan Executive.
// Daftarnya dibaca saat runtime dari env, dipisah koma.

export type SpecialRole = "superadmin" | "executive";

export const SPECIAL_HOME: Record<SpecialRole, string> = {
  superadmin: "/superadmin",
  executive: "/executive",
};

function parseNipList(value: string | undefined): string[] {
  return (value ?? "")
    .split(",")
    .map((nip) => nip.trim())
    .filter(Boolean);
}

// Urutan penting: peran pertama menentukan halaman awal.
export function getSpecialRoles(nip: string | undefined): SpecialRole[] {
  if (!nip) return [];

  const roles: SpecialRole[] = [];
  if (parseNipList(process.env.GO_SUPERADMIN).includes(nip)) roles.push("superadmin");
  if (parseNipList(process.env.GO_EXECUTIVE).includes(nip)) roles.push("executive");
  return roles;
}

export function getSpecialArea(pathname: string): SpecialRole | undefined {
  return (Object.keys(SPECIAL_HOME) as SpecialRole[]).find(
    (role) =>
      pathname === SPECIAL_HOME[role] || pathname.startsWith(`${SPECIAL_HOME[role]}/`),
  );
}