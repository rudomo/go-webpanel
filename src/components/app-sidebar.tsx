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

type NavItem = {
  title: string;
  url: string;
  icon: React.ComponentType<{ className?: string }>;
  // Hanya tampil bila ada laporan yang menunggu pemeriksaan.
  queueOnly?: boolean;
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
    title: 'Laporan Masuk',
    url: '/reports',
    icon: Inbox,
  },
  {
    // ⚠️ Tampil HANYA bila server mengembalikan antrean yang masih berisi
    // (`pendingCount > 0`). Antrean hanya terbuka bagi pemeriksa, jadi menu ini
    // lenyap sendiri bagi yang bukan — tanpa menyalin aturan peran di panel.
    title: 'Verifikasi',
    url: '/verification',
    icon: ClipboardCheck,
    queueOnly: true,
  },
  {
    // ⚠️ TIDAK disembunyikan menurut izin, berbeda dari menu Verifikasi.
    //
    // Izin `aspirations.verifier.manage` ditegakkan Spatie di server, dan
    // token Keycloak hanya membawa PERAN — panel tidak dapat mengetahuinya
    // tanpa bertanya. Menebaknya dari nama peran berarti dua salinan aturan
    // yang lambat laun berbeda.
    //
    // Jadi menunya tetap tampil, dan halamannya sendiri yang menjelaskan
    // dengan sopan bila server menjawab 403. Satu ketukan yang berakhir pada
    // penjelasan lebih baik daripada menu yang hilang tanpa sebab bagi orang
    // yang sebenarnya berhak.
    title: 'Kelola Pemeriksa',
    url: '/team',
    icon: Users,
  },
];

type AppSidebarProps = React.ComponentProps<typeof Sidebar> & {
  // Jumlah laporan menunggu verifikasi — hanya terisi untuk Kabid.
  pendingCount?: number | null;
};

export function AppSidebar({ pendingCount = null, ...props }: AppSidebarProps) {
  const pathname = usePathname();
  const { data: session } = useSession();

  const userName = session?.user?.name ?? 'Operator OPD';
  const userEmail = session?.user?.email ?? 'petugas@ponorogo.go.id';

  // Menu Verifikasi hanya muncul bila ada laporan yang menunggu pemeriksaan —
  // bukan ditebak dari peran. Server yang memutuskan lewat antreannya.
  const hasPendingQueue = pendingCount !== null && pendingCount > 0;
  const visibleNavItems = navItems.filter((item) => !item.queueOnly || hasPendingQueue);

  return (
    <Sidebar {...props}>
      <SidebarHeader className="border-b border-sidebar-border px-4 py-4">
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton size="lg" asChild className="hover:bg-sidebar-accent/50">
              <Link href="/dashboard">
                <div className="flex aspect-square size-9 items-center justify-center rounded-xl bg-sidebar-primary text-sidebar-primary-foreground font-bold tracking-tight shadow-sm">PA</div>
                <div className="grid flex-1 text-left text-sm leading-tight">
                  <span className="truncate font-bold">Panel Aduan</span>
                  <span className="truncate text-xs text-sidebar-foreground/70">Panel OPD Ponorogo</span>
                </div>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>

      <SidebarContent className="px-2 py-4">
        <SidebarGroup>
          <SidebarGroupLabel className="text-xs font-semibold text-sidebar-foreground/50 uppercase tracking-wider px-3 mb-2">Menu Utama</SidebarGroupLabel>
          <SidebarMenu className="space-y-1">
            {visibleNavItems.map((item) => {
              const isActive = item.url === '/' ? pathname === '/' : pathname.startsWith(item.url);

              return (
                <SidebarMenuItem key={item.title}>
                  <SidebarMenuButton
                    asChild
                    isActive={isActive}
                    tooltip={item.title}
                    className={cn(
                      'rounded-xl px-3 py-2.5 font-medium transition-all',
                      isActive ? 'bg-sidebar-accent text-sidebar-accent-foreground font-semibold shadow-xs' : 'text-sidebar-foreground/80 hover:bg-sidebar-accent/50 hover:text-sidebar-foreground',
                    )}
                  >
                    <Link href={item.url} className="flex items-center gap-3">
                      <item.icon className="size-4 shrink-0" />
                      <span>{item.title}</span>
                      {item.queueOnly && pendingCount !== null && pendingCount > 0 && (
                        <span
                          className="ml-auto inline-flex min-w-5 items-center justify-center rounded-full bg-destructive px-1.5 py-0.5 text-[10px] font-bold text-destructive-foreground"
                          aria-label={`${pendingCount} laporan menunggu verifikasi`}
                        >
                          {pendingCount > 99 ? '99+' : pendingCount}
                        </span>
                      )}
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              );
            })}
          </SidebarMenu>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter className="border-t border-sidebar-border p-3">
        <SidebarMenu>
          <SidebarMenuItem>
            <div className="flex w-full items-center justify-between gap-1 rounded-xl border border-sidebar-border px-1.5 py-1.5">
              <ThemeToggle />
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <SidebarMenuButton
                    size="lg"
                    className="flex-1 data-[state=open]:bg-sidebar-accent data-[state=open]:text-sidebar-accent-foreground rounded-xl"
                  >
                    <Avatar className="h-8 w-8 rounded-lg">
                      <AvatarFallback className="rounded-lg bg-sidebar-primary text-sidebar-primary-foreground font-bold text-xs">OP</AvatarFallback>
                    </Avatar>
                    <div className="grid flex-1 text-left text-sm leading-tight">
                      <span className="truncate font-semibold">{userName}</span>
                      <span className="truncate text-xs text-sidebar-foreground/70">{userEmail}</span>
                    </div>
                    <ShieldCheck className="ml-auto size-4 text-sidebar-primary" />
                  </SidebarMenuButton>
                </DropdownMenuTrigger>
                <DropdownMenuContent className="w-(--radix-dropdown-menu-trigger-width) min-w-56 rounded-xl" side="right" align="end" sideOffset={4}>
                  <DropdownMenuLabel className="font-normal p-3">
                    <div className="flex flex-col space-y-1">
                      <p className="text-sm font-semibold leading-none">{userName}</p>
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
