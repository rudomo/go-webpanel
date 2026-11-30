import { cache } from 'react';
import { api } from '@/lib/api';
import type { StaffMe } from './types';

/**
 * Identitas, izin, dan OPD petugas yang sedang masuk.
 *
 * Dibungkus `cache()` supaya layout dan halaman dalam SATU render memakai satu
 * permintaan, bukan masing-masing bertanya ke server.
 *
 * Memulangkan `null` bila gagal ditanya (jaringan, server sibuk), artinya
 * "tidak tahu", bukan "tidak berhak". Dua perlakuan, sengaja berbeda:
 *
 *  - **Menu dan penunjuk tetap tampil** (Kelola Pemeriksa, nama OPD
 *    "Tidak dapat dimuat"). Menu yang hilang bagi orang yang berhak lebih
 *    buruk daripada satu ketukan yang berakhir pada penjelasan.
 *  - **Tombol aksi disembunyikan** (`canVerifyReports(null) === false`).
 *    Tombol yang ditolak server setelah petugas menulis catatan membuang
 *    pekerjaannya. Pemeriksa yang ditunjuk pada laporan itu tetap melihat
 *    tombolnya lewat `isAssignedVerifier` di ReportDetailView.
 */
export const fetchMe = cache(async (token: string | undefined): Promise<StaffMe | null> => {
  if (!token) return null;

  try {
    const res = await api.get<{ data: StaffMe }>('/me', { token });
    return res.data ?? null;
  } catch {
    return null;
  }
});

/** Apakah server memberi izin ini kepada petugas. */
export function hasPermission(me: StaffMe | null, permission: string): boolean {
  return Array.isArray(me?.permissions) && me.permissions.includes(permission);
}

/**
 * Boleh menyetujui atau mengembalikan laporan. Sama persis dengan yang
 * diperiksa server di `approve`/`reject` (`aspirations.report.verify`).
 */
export function canVerifyReports(me: StaffMe | null): boolean {
  return hasPermission(me, 'aspirations.report.verify');
}

/** Boleh membuka Kelola Pemeriksa (`aspirations.verifier.manage`). */
export function canManageVerifiers(me: StaffMe | null): boolean {
  return hasPermission(me, 'aspirations.verifier.manage');
}
