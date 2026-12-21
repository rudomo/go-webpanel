import { Inter } from "next/font/google";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import { auth } from "@/lib/auth";
import { getSpecialRoles, type SpecialRole } from "@/lib/special-access";
import { SpecialSidebar } from "./special-sidebar";
import { SpecialTopbar } from "./special-topbar";

const inter = Inter({ subsets: ["latin"] });

export async function SpecialShell({ area, children }: { area: SpecialRole; children: React.ReactNode }) {
  const session = await auth();
  const nip = session?.user?.preferredUsername ?? "";

  return (
    <SidebarProvider
      className={`special-shell ${inter.className}`}
      style={{ "--sidebar-width": "264px", "--sidebar-width-icon": "76px" } as React.CSSProperties}
    >
      {/* Dialog dan menu dirender di body (portal), jadi font dipasang di sana juga. */}
      <style>{`body{font-family:${inter.style.fontFamily}}`}</style>
      <SpecialSidebar area={area} roles={getSpecialRoles(nip)} />
      <SidebarInset>
        <SpecialTopbar name={session?.user?.name ?? "Pengguna"} nip={nip} />
        <div className="p-4 lg:p-6">{children}</div>
      </SidebarInset>
    </SidebarProvider>
  );
}