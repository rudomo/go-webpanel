"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowLeftRight, CalendarDays, CalendarRange, LayoutDashboard, LayoutPanelLeft, Users } from "lucide-react";
import {
  Sidebar, SidebarContent, SidebarGroup, SidebarGroupLabel, SidebarHeader,
  SidebarMenu, SidebarMenuButton, SidebarMenuItem, useSidebar,
} from "@/components/ui/sidebar";
import { SPECIAL_HOME, type SpecialRole } from "@/lib/special-access";

const LABEL: Record<SpecialRole, string> = { superadmin: "Superadmin", executive: "Executive" };

const NAV = {
  superadmin: [
    { title: "Dashboard", url: "/superadmin", icon: LayoutDashboard },
    { title: "Kelola Admin PD", url: "/superadmin/admins", icon: Users },
  ],
  executive: [
    { title: "Ringkasan", url: "/executive", icon: LayoutDashboard },
    { title: "Laporan Bulanan", url: "/executive/monthly", icon: CalendarDays },
    { title: "Laporan Tahunan", url: "/executive/yearly", icon: CalendarRange },
  ],
};

export function SpecialSidebar({ area, roles }: { area: SpecialRole; roles: SpecialRole[] }) {
  const pathname = usePathname();
  const { setOpenMobile } = useSidebar();

  const item = (title: string, url: string, Icon: typeof Users, active: boolean) => (
    <SidebarMenuItem key={url}>
      <SidebarMenuButton
        asChild
        isActive={active}
        tooltip={title}
        className="h-11 gap-3 rounded-[10px] px-3 text-red-100 hover:bg-brand-light hover:text-white data-[active=true]:font-semibold data-[active=true]:text-white data-[active=true]:shadow-[inset_3px_0_0_var(--color-brand-accent)] data-[active=true]:hover:bg-brand-active md:h-10 group-data-[collapsible=icon]:size-11! group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:[&>span]:hidden"
      >
        <Link href={url} onClick={() => setOpenMobile(false)}>
          <Icon />
          <span>{title}</span>
        </Link>
      </SidebarMenuButton>
    </SidebarMenuItem>
  );

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader className="flex-row items-center gap-3 px-6 pt-6 pb-4 text-white group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:px-0">
        <span className="grid size-10 shrink-0 place-items-center rounded-[10px] bg-white text-brand-dark shadow-sm">
          <LayoutPanelLeft className="size-5" />
        </span>
        <span className="min-w-0 group-data-[collapsible=icon]:hidden">
          <span className="block truncate text-xl font-bold leading-tight tracking-tight">LAPOR BUNDA</span>
          <span className="block truncate text-xs text-red-200">{area} panel</span>
        </span>
      </SidebarHeader>
      <SidebarContent>
        {/* Pindah panel: hanya untuk pegawai yang ada di kedua daftar. */}
        {roles.length > 1 && (
          <SidebarGroup className="px-4 py-1 group-data-[collapsible=icon]:items-center group-data-[collapsible=icon]:px-3">
            <SidebarMenu className="gap-1 group-data-[collapsible=icon]:items-center">
              {roles
                .filter((role) => role !== area)
                .map((role) => item(LABEL[role], SPECIAL_HOME[role], ArrowLeftRight, false))}
            </SidebarMenu>
          </SidebarGroup>
        )}
        <SidebarGroup className="px-4 py-1 group-data-[collapsible=icon]:items-center group-data-[collapsible=icon]:px-3">
          <SidebarGroupLabel className="px-3 uppercase tracking-wider text-red-200/80 group-data-[collapsible=icon]:hidden">Navigasi</SidebarGroupLabel>
          {/* Saat diciutkan, label diganti garis pemisah. */}
          <div aria-hidden className="my-3 hidden h-px w-9 bg-brand-light group-data-[collapsible=icon]:block" />
          <SidebarMenu className="gap-1 group-data-[collapsible=icon]:items-center">
            {NAV[area].map(({ title, url, icon }) =>
              // Halaman utama cocok persis; sub-halaman cocok berdasarkan awalan.
              item(title, url, icon, url === SPECIAL_HOME[area] ? pathname === url : pathname.startsWith(url)),
            )}
          </SidebarMenu>
        </SidebarGroup>
      </SidebarContent>
    </Sidebar>
  );
}