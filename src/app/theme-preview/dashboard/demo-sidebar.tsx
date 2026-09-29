"use client";

import {
  ClipboardCheck,
  Inbox,
  LayoutDashboard,
  ShieldCheck,
  Users,
} from "lucide-react";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
} from "@/components/ui/sidebar";

// Menu demo — sengaja bukan tautan sungguhan: rute produksi butuh login.
// Yang penting di halaman ini adalah permukaan tema (token --sidebar-*),
// bukan fungsionalitas navigasi.
const DEMO_NAV = [
  { title: "Laporan Masuk", icon: Inbox },
  { title: "Verifikasi", icon: ClipboardCheck },
  { title: "Dashboard", icon: LayoutDashboard, active: true },
  { title: "Kelola Pemeriksa", icon: Users },
];

export function DemoDashboardShell({ children }: { children: React.ReactNode }) {
  return (
    <SidebarProvider>
      <Sidebar collapsible="none" className="border-r border-sidebar-border">
        <SidebarHeader className="border-b border-sidebar-border px-4 py-4">
          <div className="flex items-center gap-3">
            <div className="flex size-9 items-center justify-center rounded-xl bg-sidebar-primary text-sm font-bold tracking-tight text-sidebar-primary-foreground shadow-sm">
              PA
            </div>
            <div className="leading-tight">
              <p className="text-sm font-bold">Panel Aduan</p>
              <p className="text-[11px] font-medium text-sidebar-foreground/60">
                Panel OPD Ponorogo
              </p>
            </div>
          </div>
        </SidebarHeader>

        <SidebarContent className="px-2 py-4">
          <SidebarGroup>
            <SidebarGroupLabel className="px-3 mb-2 text-xs font-semibold tracking-wider text-sidebar-foreground/50 uppercase">
              Menu Utama
            </SidebarGroupLabel>
            <SidebarMenu className="space-y-1">
              {DEMO_NAV.map((item) => (
                <SidebarMenuItem key={item.title}>
                  <SidebarMenuButton
                    isActive={item.active}
                    tooltip={item.title}
                    className="rounded-xl px-3 py-2.5 font-medium transition-all"
                  >
                    <item.icon className="size-4 shrink-0" aria-hidden="true" />
                    <span>{item.title}</span>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroup>
        </SidebarContent>

        <SidebarFooter className="border-t border-sidebar-border p-3">
          <div className="flex items-center gap-3 rounded-xl px-3 py-2.5">
            <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-sidebar-primary text-xs font-bold text-sidebar-primary-foreground">
              OP
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-semibold">Operator OPD</p>
              <p className="truncate text-[10px] text-sidebar-foreground/50">
                petugas@ponorogo.go.id
              </p>
            </div>
            <ShieldCheck
              className="size-4 shrink-0 text-sidebar-primary"
              aria-hidden="true"
            />
          </div>
        </SidebarFooter>
      </Sidebar>

      <SidebarInset>
        <main className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8">
          {children}
        </main>
      </SidebarInset>
    </SidebarProvider>
  );
}