import { auth } from "@/lib/auth";
import { fetchVerificationQueue } from "@/features/reports/api";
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
  const pendingCount = await verificationPendingCount(session?.accessToken);

  return (
    <SidebarProvider className="h-svh">
      <AppSidebar pendingCount={pendingCount} />
      <SidebarInset className="flex-1 min-w-0 min-h-0">
        <main className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8">
          {/* Tanpa topbar, tombol ini satu-satunya cara membuka menu di mobile. */}
          <div className="mb-4 flex items-center gap-2 md:hidden">
            <SidebarTrigger className="h-11 w-11" aria-label="Buka menu navigasi" />
          </div>
          {children}
        </main>
      </SidebarInset>
    </SidebarProvider>
  );
}
