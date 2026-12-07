'use client';

import * as React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { signOut, useSession } from 'next-auth/react';
import { Inbox, ClipboardCheck, LayoutDashboard, LogOut, ShieldCheck, Users } from 'lucide-react';
import { Sidebar, SidebarContent, SidebarFooter, SidebarHeader, SidebarMenu, SidebarMenuButton, SidebarMenuItem, SidebarGroup, SidebarGroupLabel } from '@/components/ui/sidebar';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { ThemeToggle } from '@/components/theme-toggle';
import { resetReportSelection } from '@/features/reports/selection';

type NavItem = {
  title: string;
  url: string;
  icon: React.ComponentType<{ className?: string }>;
  // Hanya tampil bila pegawai masuk lewat GO_ALLOWED_ROLES.
  reportsOnly?: boolean;
  // Hanya tampil bila pegawai lolos KARENA jabatannya (menu Verifikasi).
  verificationOnly?: boolean;
  // Hanya tampil bila server memberi izin `aspirations.verifier.manage`.
  manageOnly?: boolean;
};

const navItems: NavItem[] = [
  {
    // Dashboard adalah halaman awal setelah masuk — taruh paling atas supaya
    // petugas langsung melihat pantauan ringkas sebelum masuk ke daftar.
    title: 'Dashboard',
    url: '/dashboard',
    icon: LayoutDashboard,
  },
  {
    // ⚠️ Ruang kerja OPD. Hanya untuk pegawai yang lolos lewat
    // GO_ALLOWED_ROLES — jabatan-only tetap boleh dashboard/verifikasi.
    title: 'Laporan Warga',
    url: '/reports',
    icon: Inbox,
    reportsOnly: true,
  },
  {
    // ⚠️ Tampil hanya bila alasan lolos gerbang adalah GO_ALLOWED_JABATAN.
    // Izin /me dan peran JWT tidak membuka menu ini. Angka antrean hanya
    // penanda — antrean kosong tidak berarti pegawai kehilangan akses.
    title: 'Verifikasi',
    url: '/verification',
    icon: ClipboardCheck,
    verificationOnly: true,
  },
  {
    // Disembunyikan menurut IZIN dari server (`/me`), bukan menurut nama peran
    // di token Keycloak. Dulu panel tidak dapat mengetahui izin Spatie, jadi
    // menu ini tampil bagi semua orang dan halamannya menjelaskan 403.
    //
    // Bila `/me` gagal ditanya, menu tetap tampil seperti dulu: menghilangkan
    // menu bagi orang yang sebenarnya berhak lebih buruk daripada satu ketukan
    // yang berakhir pada penjelasan.
    title: 'Kelola Pemeriksa',
    url: '/team',
    icon: Users,
    manageOnly: true,
  },
];

type AppSidebarProps = React.ComponentProps<typeof Sidebar> & {
  // Jumlah laporan menunggu verifikasi — dipakai sebagai penanda bila ada.
  pendingCount?: number | null;
  // Nama OPD pemilik sesi. null = belum tertaut OPD; undefined = /me gagal
  // ditanya, jadi tidak diketahui.
  opdName?: string | null;
  // Jabatan dari SIMAS. Informasi saja; null bila SIMAS belum punya datanya.
  jabatan?: string | null;
  // Hak melihat menu Laporan Warga — hanya bila masuk lewat GO_ALLOWED_ROLES.
  showReports?: boolean;
  // Hak melihat menu Verifikasi, dihitung Server Component dari hasil /me.
  showVerification?: boolean;
  // Izin Kelola Pemeriksa dari /me. null = tidak diketahui (menu tetap tampil).
  canManageVerifiers?: boolean | null;
};

export function AppSidebar({
  pendingCount = null,
  opdName,
  jabatan = null,
  showReports = false,
  showVerification = false,
  canManageVerifiers = null,
  ...props
}: AppSidebarProps) {
  const pathname = usePathname();
  const { data: session } = useSession();

  const userName = session?.user?.name ?? 'Operator OPD';
  const userEmail = session?.user?.email ?? 'petugas@ponorogo.go.id';

  const visibleNavItems = navItems.filter(
    (item) =>
      (!item.reportsOnly || showReports) &&
      (!item.verificationOnly || showVerification) &&
      (!item.manageOnly || canManageVerifiers !== false),
  );

  const initials =
    userName
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((word: string) => word[0]?.toUpperCase() ?? '')
      .join('') || 'OP';

  return (
    <Sidebar {...props}>
      <div className="px-6 pt-8 pb-4">
        <h1 className="text-white text-xl font-bold tracking-wide">LAPOR BUNDA</h1>
        <p className="text-white/70 text-sm mt-0.5">Panel Admin OPD</p>
      </div>

      <div className="px-4 mb-6">
        <div className="bg-white/10 rounded-xl p-4">
          <p className="text-white/70 text-xs mb-1">Perangkat Daerah</p>
          <p className="text-white font-bold text-sm">{opdName === undefined ? 'Tidak dapat dimuat' : (opdName ?? 'Belum tertaut OPD')}</p>
        </div>
      </div>

      <SidebarContent className="px-4">
        <SidebarGroup>
          <SidebarMenu className="space-y-2">
            {visibleNavItems.map((item) => {
              const isActive = item.url === '/' ? pathname === '/' : pathname.startsWith(item.url);

              return (
                <SidebarMenuItem key={item.title}>
                  <SidebarMenuButton
                    asChild
                    isActive={isActive}
                    className="rounded-xl px-4 py-6 font-medium text-white/80 hover:bg-white/10 hover:text-white data-[active=true]:bg-sidebar-accent data-[active=true]:text-white data-[active=true]:shadow-inner data-[active=true]:border data-[active=true]:border-white/5"
                  >
                    <Link
                      href={item.url}
                      onClick={() => {
                        // Buka ulang daftar = mulai dari awal, detail laporan
                        // yang sedang dipilih harus ikut tertutup.
                        if (item.url === '/reports') resetReportSelection();
                      }}
                      className="flex items-center gap-3"
                    >
                      <item.icon className="size-5 shrink-0" />
                      <span>{item.title}</span>
                      {item.verificationOnly && pendingCount !== null && pendingCount > 0 && (
                        <span className="ml-auto inline-flex min-w-5 items-center justify-center rounded-full bg-brand-accent px-2 py-0.5 text-xs font-bold text-brand-dark">{pendingCount > 99 ? '99+' : pendingCount}</span>
                      )}
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              );
            })}
          </SidebarMenu>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter className="border-t border-white/10 p-4">
        <SidebarMenu>
          <SidebarMenuItem>
            <div className="flex w-full items-center justify-between gap-1 rounded-xl border border-white/10 px-1.5 py-1.5">
              <ThemeToggle />
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <SidebarMenuButton size="lg" className="flex-1 data-[state=open]:bg-white/10 data-[state=open]:text-white rounded-xl text-white">
                    <Avatar className="h-8 w-8 rounded-lg">
                      <AvatarFallback className="rounded-lg bg-white/20 text-white font-bold text-xs">{initials}</AvatarFallback>
                    </Avatar>
                    <div className="grid flex-1 text-left text-sm leading-tight text-white">
                      <span className="truncate font-semibold">{userName}</span>
                      <span className="truncate text-xs text-white/70">{jabatan ?? userEmail}</span>
                    </div>
                  </SidebarMenuButton>
                </DropdownMenuTrigger>
                <DropdownMenuContent className="min-w-56 rounded-xl" side="right" align="end" sideOffset={4}>
                  <DropdownMenuLabel className="font-normal p-3">
                    <div className="flex flex-col space-y-1">
                      <p className="text-sm font-semibold leading-none">{userName}</p>
                      {jabatan && <p className="text-xs leading-snug text-muted-foreground">{jabatan}</p>}
                      <p className="text-xs leading-none text-muted-foreground">{userEmail}</p>
                    </div>
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={() => signOut({ callbackUrl: '/login' })} className="text-destructive focus:text-destructive cursor-pointer">
                    <LogOut className="size-4 mr-2" />
                    Keluar
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
    </Sidebar>
  );
}

function cn(...classes: (string | boolean | undefined)[]) {
  return classes.filter(Boolean).join(' ');
}
