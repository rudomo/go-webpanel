import { auth } from '@/lib/auth';
import { readGoAccessContext } from '@/lib/go-access-context';
import { canManageVerifiers, fetchMe } from '@/features/account/api';
import { NotOfficerNotice } from '@/features/account/components/not-officer-notice';
import { fetchVerificationQueue } from '@/features/reports/api';
import { AppSidebar } from '@/components/app-sidebar';
import { SidebarInset, SidebarProvider, SidebarTrigger } from '@/components/ui/sidebar';

// Layout di-render ulang saat navigasi penuh / refresh — hitungan antrean
// cukup segar untuk keperluan penanda, tidak perlu real-time.
//
// Hitungan antrean ditanyakan hanya bila menu Verifikasi tampil; penanda ini
// pelengkap dan kegagalannya tidak boleh menjatuhkan layout.
async function verificationPendingCount(token: string | undefined): Promise<number | null> {
  if (!token) return null;
  try {
    const res = await fetchVerificationQueue(token, { page: 1, per_page: 1 });
    return res.meta?.total ?? null;
  } catch {
    // Penanda hanya pelengkap — jangan biarkan gagal memuat layout.
    return null;
  }
}

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  // Alasan lolos gerbang dibawa `src/proxy.ts` lewat header internal. Nama OPD
  // dan izin verifikasi juga tersedia di sana, tetapi `/me` tetap dibaca untuk
  // jabatan, izin Kelola Pemeriksa, dan penjelasan akun non-petugas.
  const [session, goAccess] = await Promise.all([auth(), readGoAccessContext()]);
  const token = session?.accessToken;

  // Menu Laporan Warga khusus pegawai yang masuk lewat GO_ALLOWED_ROLES.
  const showReports = goAccess.byRole;

  // Menu Verifikasi hanya untuk pegawai yang lolos KARENA GO_ALLOWED_JABATAN.
  // Izin /me dan peran JWT dipakai untuk tombol di detail, bukan untuk menu.
  // Antrean kosong tidak membuat menu hilang.
  const showVerification = goAccess.reason === 'jabatan';

  // Sejajar: `fetchMe` memulangkan null saat gagal, tidak melempar.
  const [me, pendingCount] = await Promise.all([
    fetchMe(token),
    showVerification ? verificationPendingCount(token) : Promise.resolve(null),
  ]);

  // ASN yang berhasil masuk lewat SSO tetapi belum diajukan sebagai petugas.
  // Tanpa ini ia melihat panel lengkap yang setiap halamannya menjawab 403.
  // `me === null` (server sesaat tak terjangkau) TIDAK masuk cabang ini:
  // tidak tahu bukan berarti tidak berhak, dan server tetap memeriksa izin.
  //
  // Dicek `=== false`, bukan `!me.is_petugas`: bila suatu hari server tidak
  // mengirim kolom ini, `!undefined` akan mengunci SEMUA petugas di layar ini.
  // Ini bukan gerbang keamanan; server tetap memeriksa izin di setiap request.
  if (me?.is_petugas === false) {
    return <NotOfficerNotice name={me.name} nip={me.nip} />;
  }

  // Nama OPD dari server (`/me`), bukan ditebak dari laporan pertama.
  // undefined = `/me` gagal (tidak diketahui); null = memang belum tertaut.
  // Lingkup "all" didahulukan: pengawas lintas OPD yang juga anggota satu OPD
  // tetap melihat seluruh OPD, bukan hanya OPD keanggotaannya. Bila `/me` gagal
  // tetapi proxy masih membawa nama OPD, nilai itu dipakai sebagai cadangan.
  const opdName =
    me === null
      ? (goAccess.opdName ?? undefined)
      : me.scope === 'all'
        ? 'Semua Perangkat Daerah'
        : (me.opd?.name ?? null);

  return (
    <SidebarProvider className="h-svh">
      <AppSidebar
        pendingCount={pendingCount}
        opdName={opdName}
        jabatan={me?.simas?.jabatan ?? null}
        showReports={showReports}
        showVerification={showVerification}
        canManageVerifiers={me ? canManageVerifiers(me) : null}
      />
      <SidebarInset className="flex-1 min-w-0 min-h-0 bg-sidebar">
        <main className="flex-1 flex flex-col bg-[#F9FAFB] h-full overflow-hidden rounded-l-2xl shadow-[-5px_0_15px_rgba(0,0,0,0.05)] z-10 relative">
          <div className="md:hidden p-4">
            <SidebarTrigger className="h-11 w-11" aria-label="Buka menu navigasi" />
          </div>
          <div className="flex-1 overflow-y-auto">{children}</div>
        </main>
      </SidebarInset>
    </SidebarProvider>
  );
}
