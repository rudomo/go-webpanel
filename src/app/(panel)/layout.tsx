import { auth } from "@/lib/auth";
import { readGoAccessContext } from "@/lib/go-access-context";
import { fetchVerificationQueue } from "@/features/reports/api";
import { AppSidebar } from "@/components/app-sidebar";
import { SidebarInset, SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";

// Layout di-render ulang saat navigasi penuh / refresh — hitungan antrean
// cukup segar untuk keperluan penanda, tidak perlu real-time.
//
// Hitungan antrean ditanyakan hanya bila menu Verifikasi tampil; penanda ini
// pelengkap dan kegagalannya tidak boleh menjatuhkan layout. Nama OPD sudah
// dibawa proxy dari /me, jadi layout tidak perlu memanggil daftar laporan.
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
  const [session, goAccess] = await Promise.all([
    auth(),
    readGoAccessContext(),
  ]);

  // Menu Laporan Warga khusus pegawai yang masuk lewat GO_ALLOWED_ROLES.
  const showReports = goAccess.byRole;

  // Menu Verifikasi hanya untuk pegawai yang lolos KARENA GO_ALLOWED_JABATAN.
  // Izin /me dan peran JWT dipakai untuk tombol di detail, bukan untuk menu.
  // Antrean kosong tidak membuat menu hilang.
  const showVerification = goAccess.reason === "jabatan";

  const pendingCount = showVerification
    ? await verificationPendingCount(session?.accessToken)
    : null;

  return (
    <SidebarProvider className="h-svh">
      <AppSidebar
        pendingCount={pendingCount}
        opdName={goAccess.opdName}
        showReports={showReports}
        showVerification={showVerification}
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
