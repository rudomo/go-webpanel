import { canVerifyReports } from "@/lib/roles";
import { auth } from "@/lib/auth";
import { fetchVerificationQueue } from "@/features/reports/api";
import { AppSidebar } from "@/components/app-sidebar";
import { SiteHeader } from "@/components/site-header";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";

// Layout di-render ulang saat navigasi penuh / refresh — hitungan antrean
// cukup segar untuk keperluan penanda, tidak perlu real-time.
async function verificationPendingCount(
  roles: string[] | undefined,
  token: string | undefined,
): Promise<number | null> {
  if (!token || !canVerifyReports(roles)) return null;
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
  const pendingCount = await verificationPendingCount(
    session?.user?.roles,
    session?.accessToken,
  );

  return (
    <div className="[--header-height:calc(--spacing(16))] min-h-screen flex flex-col">
      <SidebarProvider className="flex flex-col flex-1">
        <SiteHeader />
        <div className="flex flex-1 min-h-0">
          <AppSidebar pendingCount={pendingCount} />
          <SidebarInset className="flex-1 min-w-0">
            <main className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8">{children}</main>
          </SidebarInset>
        </div>
      </SidebarProvider>
    </div>
  );
}
