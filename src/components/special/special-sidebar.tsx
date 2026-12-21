"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowLeftRight, LayoutDashboard, Users } from "lucide-react";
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
  executive: [{ title: "Dashboard", url: "/executive", icon: LayoutDashboard }],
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
        className="h-10 text-sidebar-foreground data-[active=true]:font-semibold data-[active=true]:shadow-[inset_3px_0_0_var(--color-brand-accent)]"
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
      <SidebarHeader className="px-4 py-5 text-sidebar-foreground group-data-[collapsible=icon]:hidden">
        <span className="text-xl font-bold leading-tight">LAPOR BUNDA</span>
        <span className="text-xs opacity-80">{area} panel</span>
      </SidebarHeader>
      <SidebarContent>
        {/* Pindah panel: hanya untuk pegawai yang ada di kedua daftar. */}
        {roles.length > 1 && (
          <SidebarGroup>
            <SidebarMenu>
              {roles
                .filter((role) => role !== area)
                .map((role) => item(LABEL[role], SPECIAL_HOME[role], ArrowLeftRight, false))}
            </SidebarMenu>
          </SidebarGroup>
        )}
        <SidebarGroup>
          <SidebarGroupLabel className="uppercase text-sidebar-foreground/70">Navigasi</SidebarGroupLabel>
          <SidebarMenu>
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