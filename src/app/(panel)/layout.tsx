import { auth } from "@/lib/auth";
import { fetchReports, fetchVerificationQueue } from "@/features/reports/api";
import { AppSidebar } from "@/components/app-sidebar";
import { SidebarInset, SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";

// Layout di-render ulang saat navigasi penuh / refresh — hitungan antrean
// cukup segar untuk keperluan penanda, tidak perlu real-time.
//
// Cek dilakukan untuk siapa pun: antrean hanya terbuka bagi pemeriksa (server
// menolak yang bukan dengan 403), jadi "ada antrean" sekaligus berarti "akun
// ini pemeriksa". Yang gagal ditanya dianggap tidak melihat apa-apa.
// Token Keycloak tidak membawa nama OPD, dan server belum menyediakan endpoint
// profil pegawai. Satu-satunya sumber resmi saat ini adalah laporan milik OPD
// pemanggil — server sudah menyaringnya menurut OPD dari JWT.
async function currentOpdName(token: string | undefined): Promise<string | null> {
  if (!token) return null;
  try {
    const res = await fetchReports(token, { page: 1, per_page: 1 });
    return res.data?.find((report) => report.opd_name)?.opd_name ?? null;
  } catch {
    // Nama OPD hanya pelengkap — jangan biarkan gagalnya menjatuhkan layout.
    return null;
  }
}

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
  const [pendingCount, opdName] = await Promise.all([
    verificationPendingCount(session?.accessToken),
    currentOpdName(session?.accessToken),
  ]);

  return (
    <SidebarProvider className="h-svh">
      <AppSidebar pendingCount={pendingCount} opdName={opdName} />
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
