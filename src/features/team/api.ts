import { api } from "@/lib/api";

export type OpdMember = {
  id: number;
  name: string;
  email: string;
  is_verifier: boolean;
};

export type OpdMemberResult = {
  data: OpdMember[];
  /** `not_linked_to_opd` bila akun petugas belum tertaut perangkat daerah. */
  reason?: "not_linked_to_opd";
};

/**
 * Pegawai di OPD petugas yang sedang masuk.
 *
 * ⚠️ **Selalu terbatas pada OPD pemanggil** — server yang menentukannya lewat
 * `MembershipResolver`, bukan parameter dari panel. Admin Dinas PU tidak dapat
 * melihat pegawai Dinas Kesehatan meski mengubah permintaannya.
 *
 * Menuntut izin `aspirations.verifier.manage`; tanpa itu server menjawab 403.
 */
export async function fetchOpdMembers(token: string): Promise<OpdMemberResult> {
  const res = await api.get<{
    data: OpdMember[];
    meta?: { reason?: string };
  }>("/opd/members", { token });

  return {
    data: res.data ?? [],
    reason: res.meta?.reason as OpdMemberResult["reason"],
  };
}

/** Menjadikan seorang pegawai sebagai pemeriksa. */
export function assignVerifier(token: string, id: number) {
  return api.post(`/opd/members/${id}/verifier`, {}, { token });
}

/**
 * Mencabut peran pemeriksa.
 *
 * ⚠️ Server menolak bila ia **satu-satunya** pemeriksa di OPD itu — tanpa
 * penjagaan itu, sebuah OPD dapat kehilangan seluruh pemeriksanya dan setiap
 * laporan yang sudah ditangani menggantung tanpa jalan keluar.
 */
export function revokeVerifier(token: string, id: number) {
  return api.delete(`/opd/members/${id}/verifier`, { token });
}

export type MemberRequest = {
  id: number;
  nip: string;
  name: string | null;
  role: string;
  role_label: string;
  note: string | null;
  status: "pending" | "approved" | "rejected";
  decision_note: string | null;
  created_at: string | null;
  decided_at: string | null;
};

export type MemberRequestResult = {
  data: MemberRequest[];
  /** Peran yang boleh diajukan: nama peran → label. Dari server, bukan disalin di panel. */
  roles: Record<string, string>;
  reason?: "not_linked_to_opd";
};

/**
 * Pengajuan petugas baru dari OPD pemanggil (50 terbaru).
 *
 * ⚠️ Mengajukan, BUKAN menautkan: keputusannya tetap di admin Registry
 * Nawasara. Menautkan pegawai ke OPD memberinya akses ke seluruh laporan OPD
 * itu, jadi tidak boleh terjadi tanpa pemeriksaan pihak kedua.
 */
export async function fetchMemberRequests(token: string): Promise<MemberRequestResult> {
  const res = await api.get<{
    data: MemberRequest[];
    meta?: { reason?: string; roles?: Record<string, string> };
  }>("/opd/member-requests", { token });

  return {
    data: res.data ?? [],
    roles: res.meta?.roles ?? {},
    reason: res.meta?.reason as MemberRequestResult["reason"],
  };
}

/** Ajukan pegawai (berdasarkan NIP) sebagai petugas atau Kabid di OPD pemanggil. */
export function submitMemberRequest(
  token: string,
  payload: { nip: string; role: string; note?: string },
) {
  return api.post("/opd/member-requests", payload, { token });
}

export type OpdEmployee = {
  nip: string;
  name: string | null;
  jabatan: string | null;
  jenis_jabatan: string | null;
  is_struktural: boolean;
  unit: string | null;
  /** Peran petugas GO yang sudah dipegang; null bila belum petugas. */
  officer_role: string | null;
  officer_role_label: string | null;
  /** Peran yang sedang diajukan dan menunggu persetujuan. */
  pending_role: string | null;
  pending_role_label: string | null;
  synced_at: string | null;
};

export type OpdEmployeeResult = {
  data: OpdEmployee[];
  opdName: string | null;
  currentPage: number;
  lastPage: number;
  total: number;
  reason?: "not_linked_to_opd";
};

/**
 * Pegawai OPD pemanggil menurut direktori SIMAS Hebat (25 per halaman),
 * untuk memilih siapa yang diajukan sebagai petugas atau Kabid.
 *
 * ⚠️ Direktori SIMAS masih dilengkapi bertahap untuk seluruh ASN. Pegawai yang
 * belum muncul tetap dapat diajukan dengan mengetik NIP-nya.
 *
 * Menuntut izin `aspirations.verifier.manage`; dibatasi ke OPD pemanggil oleh
 * server.
 */
export async function fetchOpdEmployees(
  token: string,
  params: { q?: string; page?: number } = {},
): Promise<OpdEmployeeResult> {
  const search = new URLSearchParams();
  if (params.q) search.set("q", params.q);
  if (params.page && params.page > 1) search.set("page", String(params.page));
  const qs = search.toString();

  const res = await api.get<{
    data: OpdEmployee[];
    meta?: { reason?: string; opd?: string | null; current_page?: number; last_page?: number; total?: number };
  }>(`/opd/employees${qs ? `?${qs}` : ""}`, { token });

  return {
    data: res.data ?? [],
    opdName: res.meta?.opd ?? null,
    currentPage: res.meta?.current_page ?? 1,
    lastPage: res.meta?.last_page ?? 1,
    total: res.meta?.total ?? 0,
    reason: res.meta?.reason as OpdEmployeeResult["reason"],
  };
}
