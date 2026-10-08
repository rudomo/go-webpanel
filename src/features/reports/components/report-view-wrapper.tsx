'use client';

import { useState } from 'react';
import { ReportFilters } from './report-filters';
import { ReportTabs } from './report-tabs';
import { ReportTable } from './report-table';
import { ReportPagination } from './report-pagination';
import { ReportDetailPanel } from './report-detail-panel';
import { ReportListItem, ReportCategory, PaginatedMeta } from '../types';

export function ReportViewWrapper({ reports, meta }: { reports: ReportListItem[]; meta?: PaginatedMeta }) {
  const [activeReport, setActiveReport] = useState<ReportListItem | null>(null);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      <div className="lg:col-span-7 flex flex-col gap-4">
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

      {/* Right Column: Detail Panel */}
      <div className="lg:col-span-5 bg-white rounded-xl border border-gray-200 shadow-sm p-6 flex flex-col h-[700px]">
        {activeReport ? <ReportDetailPanel reportCode={activeReport.code} /> : <p className="text-gray-400">Pilih laporan untuk melihat detail</p>}
      </div>
    </div>
  );
}
