import { Suspense } from "react";
import { auth } from "@/lib/auth";
import { fetchReports } from "@/features/reports/api";
import { ErrorState } from "@/components/error-state";
import { TableLoadingState } from "@/components/loading-state";
import { ReportViewWrapper } from "@/features/reports/components/report-view-wrapper";
import { PaginatedResponse, ReportListItem } from "@/features/reports/types";

type PageProps = {
  searchParams: Promise<{
    page?: string;
    status?: string;
    category?: string;
    search?: string;
  }>;
};

async function ReportListContent({ searchParams }: PageProps) {
  const session = await auth();
  const token = session?.accessToken;

  if (!token) {
    return <ErrorState message="Sesi tidak valid atau telah berakhir. Silakan masuk kembali." />;
  }

  const params = await searchParams;
  const page = Number(params.page ?? 1);
  const status = params.status ?? "dispatched";
  const search = params.search || undefined;

  let res: PaginatedResponse<ReportListItem> | null = null;

  try {
    res = await fetchReports(token, {
      page,
      per_page: 10,
      status,
      q: search,
    });
  } catch {
    //
  }

  return <ReportViewWrapper reports={res?.data ?? []} meta={res?.meta} />;
}

export default async function ReportsPage(props: PageProps) {
  return (
    <div className="flex-1 overflow-y-auto px-8 py-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Laporan Masuk</h2>
          <p className="text-sm text-gray-500 mt-0.5">
            Skor kinerja OPD Anda: <span className="text-red-600 font-bold">61%</span> - rata-rata tanggapan 2.4 hari
          </p>
        </div>
      </div>

      <Suspense fallback={<TableLoadingState rows={8} />}>
        <ReportListContent searchParams={props.searchParams} />
      </Suspense>
    </div>
  );
}