import { Suspense } from "react";
import { auth } from "@/lib/auth";
import { fetchReports } from "@/features/reports/api";
import { ErrorState } from "@/components/error-state";
import { TableLoadingState } from "@/components/loading-state";
import { ReportViewWrapper } from "@/features/reports/components/report-view-wrapper";
import { PaginatedResponse, ReportListItem } from "@/features/reports/types";
import { Card } from "@/components/ui/card";
import { Inbox, Clock, CheckCircle2, TriangleAlert } from "lucide-react";

type PageProps = {
  searchParams: Promise<{
    page?: string;
    status?: string;
    category?: string;
    search?: string;
  }>;
};

// Stats Component
function StatsGrid() {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-5 mb-6">
      <Card className="p-5 flex flex-col rounded-xl border border-gray-100 shadow-sm">
        <div className="flex items-center gap-3 mb-2 text-gray-600">
          <Inbox className="size-5 text-orange-500" />
          <span className="text-sm">Perlu Tindakan</span>
        </div>
        <h3 className="text-3xl font-bold text-gray-900 mb-1">12</h3>
        <p className="text-xs text-gray-400">Belum ditanggapi</p>
      </Card>
      <Card className="p-5 flex flex-col rounded-xl border border-gray-100 shadow-sm">
        <div className="flex items-center gap-3 mb-2 text-gray-600">
          <Clock className="size-5 text-blue-500" />
          <span className="text-sm">Sedang Ditangani</span>
        </div>
        <h3 className="text-3xl font-bold text-gray-900 mb-1">34</h3>
        <p className="text-xs text-gray-400">Dalam pengerjaan</p>
      </Card>
      <Card className="p-5 flex flex-col rounded-xl border border-gray-100 shadow-sm">
        <div className="flex items-center gap-3 mb-2 text-gray-600">
          <CheckCircle2 className="size-5 text-emerald-500" />
          <span className="text-sm">Selesai Bulan Ini</span>
        </div>
        <h3 className="text-3xl font-bold text-gray-900 mb-1">89</h3>
        <p className="text-xs text-gray-400">Agustus 2026</p>
      </Card>
      <Card className="p-5 flex flex-col rounded-xl border border-gray-100 shadow-sm">
        <div className="flex items-center gap-3 mb-2 text-gray-600">
          <TriangleAlert className="size-5 text-red-500" />
          <span className="text-sm">Lewat Batas Waktu</span>
        </div>
        <h3 className="text-3xl font-bold text-gray-900 mb-1">7</h3>
        <p className="text-xs text-gray-400">Segera tangani</p>
      </Card>
    </div>
  );
}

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

      <StatsGrid />

      <Suspense fallback={<TableLoadingState rows={8} />}>
        <ReportListContent searchParams={props.searchParams} />
      </Suspense>
    </div>
  );
}