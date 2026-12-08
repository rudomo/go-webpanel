'use client';

import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { cn } from '@/lib/utils';
import { onReportSelectionReset } from '../selection';
import { ReportFilters } from './report-filters';
import { ReportTabs } from './report-tabs';
import { ReportTable } from './report-table';
import { ReportPagination } from './report-pagination';
import { ReportDetailPanel } from './report-detail-panel';
import { ReportListItem, ReportCategory, PaginatedMeta } from '../types';

export function ReportViewWrapper({ reports, meta }: { reports: ReportListItem[]; meta?: PaginatedMeta }) {
  const [activeReport, setActiveReport] = useState<ReportListItem | null>(null);

  // Menu "Laporan Warga" meminta daftar kembali ke keadaan awal. Dengarkan
  // sinyalnya di sini karena state ini tidak otomatis hilang saat rute sama
  // dibuka ulang.
  useEffect(() => onReportSelectionReset(() => setActiveReport(null)), []);

  return (
    <div className={cn('grid grid-cols-1 gap-6 items-start', activeReport && 'lg:grid-cols-12')}>
      <div className={cn('flex flex-col gap-4', activeReport ? 'lg:col-span-7' : 'lg:col-span-12')}>
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden flex flex-col">
          <div className="flex items-center justify-between border-b border-gray-200 px-4">
            <ReportTabs />
            <div className="py-2">
              <ReportFilters categories={[]} />
            </div>
          </div>
          <div className="mt-4">
            <ReportTable reports={reports} onReportSelect={setActiveReport} />
          </div>
        </div>
        {meta && <ReportPagination currentPage={meta.current_page} totalPages={meta.last_page} total={meta.total} />}
      </div>

      {/* Detail hanya dipasang setelah laporan dipilih, supaya tabel memakai
          lebar penuh saat menu Laporan Warga pertama dibuka. */}
      {activeReport && (
        <div className="relative lg:col-span-5 bg-white rounded-xl border border-gray-200 shadow-sm p-6 flex flex-col h-[700px]">
          {/* Tutup detail secara sengaja: kembalikan tabel ke lebar penuh. */}
          <button
            type="button"
            onClick={() => setActiveReport(null)}
            aria-label="Tutup detail laporan"
            className="cursor-pointer group absolute -top-2 -right-2 z-10 flex size-11 items-center justify-center rounded-lg text-gray-500 focus-visible:outline-2 focus-visible:outline-brand-dark"
          >
            {/* Kotaknya kecil, tetapi area klik tetap 44 px untuk tablet. */}
            <span className="flex size-7 items-center justify-center rounded-md transition-colors group-hover:bg-gray-100 group-hover:text-gray-700">
              <X className="size-3.5" aria-hidden="true" />
            </span>
          </button>
          {/* Key mengikuti kode laporan supaya animasi enter diputar ulang setiap
              kali baris lain dipilih, bukan hanya sekali saat komponen mount. */}
          <div key={activeReport.code} className="h-full animate-in fade-in-0 slide-in-from-right-8 duration-300 ease-out motion-reduce:animate-none">
            <ReportDetailPanel reportCode={activeReport.code} onClose={() => setActiveReport(null)} />
          </div>
        </div>
      )}
    </div>
  );
}
