'use client';

import { usePathname } from 'next/navigation';
import { PanelLeftIcon, BellIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { useSidebar } from '@/components/ui/sidebar';

const PAGE_TITLES: Record<string, { title: string; subtitle: string }> = {
  '/': { title: 'Laporan Masuk', subtitle: 'Daftar laporan masyarakat yang diteruskan ke OPD Anda' },
  '/verification': { title: 'Verifikasi Kabid', subtitle: 'Antrean laporan yang menunggu pemeriksaan Kepala Bidang' },
  '/dashboard': { title: 'Dashboard Kabupaten', subtitle: 'Pantauan kinerja penanganan laporan dan statistik' },
  '/team': { title: 'Kelola Pemeriksa', subtitle: 'Tetapkan siapa yang boleh memverifikasi laporan di perangkat daerah Anda' },
};

export function SiteHeader() {
  const { toggleSidebar } = useSidebar();
  const pathname = usePathname();

  const currentInfo = PAGE_TITLES[pathname] ?? {
    title: 'Panel OPD',
    subtitle: 'Sistem Penanganan Laporan Masyarakat',
  };

  return (
    <header className="sticky top-0 z-50 flex w-full items-center border-b bg-card shadow-xs">
      <div className="flex h-(--header-height) w-full items-center gap-4 px-4 sm:px-6">
        <Button className="h-11 w-11 text-muted-foreground hover:text-foreground" variant="ghost" size="icon" onClick={toggleSidebar} aria-label="Toggle Sidebar">
          <PanelLeftIcon className="size-5" />
        </Button>
        <Separator orientation="vertical" className="mr-2 data-vertical:h-5 data-vertical:self-auto" />
        <div className="flex flex-col">
          <h1 className="text-sm sm:text-base font-bold text-foreground leading-tight">{currentInfo.title}</h1>
          <p className="hidden sm:block text-xs text-muted-foreground">{currentInfo.subtitle}</p>
        </div>

        <div className="flex-1" />

        <Button variant="ghost" size="icon" className="h-11 w-11 text-muted-foreground hover:text-foreground relative" aria-label="Notifikasi">
          <BellIcon className="size-5" />
          <span className="absolute top-2 right-2 size-2 rounded-full bg-primary" />
        </Button>
      </div>
    </header>
  );
}
