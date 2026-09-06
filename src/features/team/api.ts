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
