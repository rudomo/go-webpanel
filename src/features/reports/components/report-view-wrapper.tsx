'use client';

import { useState } from 'react';
import { cn } from '@/lib/utils';
import { ReportFilters } from './report-filters';
import { ReportTabs } from './report-tabs';
import { ReportTable } from './report-table';
import { ReportPagination } from './report-pagination';
import { ReportDetailPanel } from './report-detail-panel';
import { ReportListItem, ReportCategory, PaginatedMeta } from '../types';

export function ReportViewWrapper({ reports, meta }: { reports: ReportListItem[]; meta?: PaginatedMeta }) {
  const [activeReport, setActiveReport] = useState<ReportListItem | null>(null);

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
        <div className="lg:col-span-5 overflow-hidden bg-white rounded-xl border border-gray-200 shadow-sm p-6 flex flex-col h-[700px]">
          {/* Key mengikuti kode laporan supaya animasi enter diputar ulang setiap
              kali baris lain dipilih, bukan hanya sekali saat komponen mount. */}
          <div
            key={activeReport.code}
            className="h-full animate-in fade-in-0 slide-in-from-right-8 duration-300 ease-out motion-reduce:animate-none"
          >
            <ReportDetailPanel reportCode={activeReport.code} />
          </div>
        </div>
      )}
    </div>
  );
}
