import { api } from "@/lib/api";
import type { DashboardData } from "./types";

/**
 * Isi dashboard — satu panggilan, dihitung server.
 *
 * ⚠️ **Versi sebelumnya menghitungnya di sini**, dengan menarik seluruh laporan
 * lewat sampai 30 permintaan beruntun (`MAX_PAGES × PER_PAGE` = 3.000 baris
 * lengkap, termasuk `timeline`, `photos`, dan `location` yang tidak satu pun
 * dipakai menggambar ringkasan).
 *
 * Dengan 14 laporan itu belum terasa. Pada 3.000 laporan — sekitar setahun
 * operasi — dashboard berhenti dapat dibuka, dan yang lebih buruk: batas 30
 * halaman membuat angkanya **diam-diam salah** begitu terlampaui, tanpa
 * memberi tahu siapa pun.
 *
 * Seluruh agregasi itu dihapus saat server membuka endpoint ini. Yang tersisa
 * hanya menggambar.
 */
export async function fetchDashboard(
  token: string,
  period: string,
): Promise<DashboardData> {
  const res = await api.get<{ data: DashboardData }>(
    `/dashboard/summary?period=${encodeURIComponent(period)}`,
    { token },
  );

  return res.data;
}
