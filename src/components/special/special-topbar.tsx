"use client";

import { usePathname } from "next/navigation";
import { signOut } from "next-auth/react";
import { useTheme } from "next-themes";
import { ArrowLeftToLine, ArrowRightToLine, LogOut, Menu, Moon, Sun } from "lucide-react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { useSidebar } from "@/components/ui/sidebar";

const SQUARE =
  "size-11 rounded-[10px] bg-card hover:border-brand-active hover:bg-card hover:text-brand-active md:size-[38px] dark:hover:border-brand-accent dark:hover:text-brand-accent";

export function SpecialTopbar({ name, nip }: { name: string; nip: string }) {
  const pathname = usePathname();
  const { resolvedTheme, setTheme } = useTheme();
  const { state, toggleSidebar } = useSidebar();
  const collapsed = state === "collapsed";
  const title = pathname.startsWith("/superadmin/admins") ? "Kelola Admin PD" : "Dashboard";
  const initials = name.split(/\s+/).slice(0, 2).map((word) => word[0]?.toUpperCase()).join("");

  return (
    <header className="sticky top-0 z-20 flex items-center gap-3 border-b bg-background/90 px-3 py-2.5 backdrop-blur-md lg:px-6">
      <Button variant="outline" size="icon" className={`${SQUARE} md:hidden`} aria-label="Buka menu" onClick={toggleSidebar}>
        <Menu className="size-5" />
      </Button>
      <Button
        variant="outline"
        size="icon"
        className={`${SQUARE} hidden md:inline-flex`}
        aria-label={collapsed ? "Perluas menu samping" : "Ciutkan menu samping"}
        aria-expanded={!collapsed}
        onClick={toggleSidebar}
      >
        {collapsed ? <ArrowRightToLine /> : <ArrowLeftToLine />}
      </Button>
      <h2 className="text-base font-semibold">{title}</h2>
      <div className="ml-auto flex items-center gap-3">
        <Button
          variant="outline"
          size="icon"
          className={SQUARE}
          aria-label="Ganti tema terang/gelap"
          onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
        >
          <Moon className="dark:hidden" />
          <Sun className="hidden dark:block" />
        </Button>
        <DropdownMenu>
          <DropdownMenuTrigger className="flex min-h-11 items-center gap-2.5 text-left">
            <span className="hidden leading-tight sm:block sm:text-right">
              <span className="block text-sm font-semibold">{name}</span>
              <span className="block text-xs text-muted-foreground">NIP {nip}</span>
            </span>
            <Avatar className="size-11 md:size-[38px]">
              <AvatarFallback className="bg-brand-dark font-semibold text-white">{initials}</AvatarFallback>
            </Avatar>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-48 rounded-xl py-1.5">
            <DropdownMenuItem onClick={() => signOut({ callbackUrl: "/login" })}>
              <LogOut className="mr-2 size-4" />
              Keluar
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}