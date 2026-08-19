"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut } from "next-auth/react";
import {
  LayoutDashboard,
  Inbox,
  ClipboardCheck,
  LogOut,
} from "lucide-react";
import { cn } from "@/lib/utils";

const NAV_ITEMS = [
  {
    label: "Kotak Masuk",
    href: "/",
    icon: Inbox,
  },
  {
    label: "Verifikasi",
    href: "/verifikasi",
    icon: ClipboardCheck,
  },
  {
    label: "Dashboard",
    href: "/dashboard",
    icon: LayoutDashboard,
  },
] as const;

export function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="hidden lg:flex lg:w-64 lg:flex-col bg-sidebar text-sidebar-foreground">
      {/* Logo */}
      <div className="flex h-16 items-center gap-3 px-5">
        <div className="flex size-9 items-center justify-center rounded-xl bg-sidebar-primary/20 text-sidebar-primary text-sm font-bold tracking-tight">
          LB
        </div>
        <div className="leading-tight">
          <span className="text-sm font-bold">Lapor Bunda</span>
          <span className="block text-[11px] font-medium text-sidebar-foreground/60">
            Panel OPD
          </span>
        </div>
      </div>

      {/* Navigasi */}
      <nav className="flex-1 space-y-1 px-3 mt-2">
        {NAV_ITEMS.map((item) => {
          const isActive =
            item.href === "/"
              ? pathname === "/"
              : pathname.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all",
                isActive
                  ? "bg-white/15 text-white shadow-sm"
                  : "text-sidebar-foreground/60 hover:bg-white/8 hover:text-sidebar-foreground",
              )}
            >
              <item.icon className="size-[18px] shrink-0" aria-hidden="true" />
              {item.label}
            </Link>
          );
        })}
      </nav>

      {/* Profil & Keluar */}
      <div className="border-t border-white/10 p-3 space-y-1">
        <div className="flex items-center gap-3 rounded-xl px-3 py-2.5">
          <div className="flex size-8 items-center justify-center rounded-full bg-sidebar-primary/20 text-sidebar-primary text-xs font-bold">
            OP
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-xs font-semibold truncate">Operator OPD</p>
            <p className="text-[10px] text-sidebar-foreground/50 truncate">petugas@ponorogo.go.id</p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => signOut({ callbackUrl: "/login" })}
          className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-sidebar-foreground/60 transition-all hover:bg-white/8 hover:text-sidebar-foreground"
        >
          <LogOut className="size-[18px] shrink-0" aria-hidden="true" />
          Keluar
        </button>
      </div>
    </aside>
  );
}
