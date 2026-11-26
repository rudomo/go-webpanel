import { auth } from "@/lib/auth";
import { fetchVerificationQueue } from "@/features/reports/api";
import { canManageVerifiers, fetchMe } from "@/features/account/api";
import { NotOfficerNotice } from "@/features/account/components/not-officer-notice";
import { AppSidebar } from "@/components/app-sidebar";
import { SidebarInset, SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";

// Layout di-render ulang saat navigasi penuh / refresh — hitungan antrean
// cukup segar untuk keperluan penanda, tidak perlu real-time.
//
// Cek dilakukan untuk siapa pun: antrean hanya terbuka bagi pemeriksa (server
// menolak yang bukan dengan 403), jadi "ada antrean" sekaligus berarti "akun
// ini pemeriksa". Yang gagal ditanya dianggap tidak melihat apa-apa.
async function verificationPendingCount(
  token: string | undefined,
): Promise<number | null> {
  if (!token) return null;
  try {
    const res = await fetchVerificationQueue(token, { page: 1, per_page: 1 });
    return res.meta?.total ?? null;
  } catch {
    // Penanda hanya pelengkap — jangan biarkan gagal memuat layout.
    return null;
  }
}

export default async function PanelLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await auth();
  const [pendingCount, me] = await Promise.all([
    verificationPendingCount(session?.accessToken),
    fetchMe(session?.accessToken),
  ]);

  // ASN yang berhasil masuk lewat SSO tetapi belum diajukan sebagai petugas.
  // Tanpa ini ia melihat panel lengkap yang setiap halamannya menjawab 403.
  // `me === null` (server sesaat tak terjangkau) TIDAK masuk cabang ini:
  // tidak tahu bukan berarti tidak berhak, dan server tetap memeriksa izin.
  //
  // Dicek `=== false`, bukan `!me.is_petugas`: bila suatu hari server tidak
  // mengirim kolom ini, `!undefined` akan mengunci SEMUA petugas di layar ini.
  //
  // Ini bukan gerbang keamanan. Halaman di bawahnya tetap dirender dan server
  // tetap memeriksa izin di setiap permintaan; layar ini hanya penjelasan.
  if (me?.is_petugas === false) {
    return <NotOfficerNotice name={me.name} nip={me.nip} />;
  }

  // Nama OPD dari server (`/me`), bukan ditebak dari laporan pertama: OPD
  // tanpa laporan dulu tampil kosong, dan pengawas lintas OPD tampil sebagai
  // OPD laporan teratas.
  // undefined = `/me` gagal (tidak diketahui); null = memang belum tertaut.
  // Lingkup "all" didahulukan: pengawas lintas OPD yang juga anggota satu OPD
  // tetap melihat seluruh OPD, bukan hanya OPD keanggotaannya.
  const opdName = me === null ? undefined : me.scope === "all" ? "Semua Perangkat Daerah" : (me.opd?.name ?? null);

  return (
    <SidebarProvider className="h-svh">
      <AppSidebar
        pendingCount={pendingCount}
        opdName={opdName}
        jabatan={me?.simas?.jabatan ?? null}
        canManageVerifiers={me ? canManageVerifiers(me) : null}
      />
      <SidebarInset className="flex-1 min-w-0 min-h-0 bg-sidebar">
        <main className="flex-1 flex flex-col bg-[#F9FAFB] h-full overflow-hidden rounded-l-2xl shadow-[-5px_0_15px_rgba(0,0,0,0.05)] z-10 relative">
          <div className="md:hidden p-4">
            <SidebarTrigger className="h-11 w-11" aria-label="Buka menu navigasi" />
          </div>
          <div className="flex-1 overflow-y-auto">
            {children}
          </div>
        </main>
      </SidebarInset>
    </SidebarProvider>
  );
}
