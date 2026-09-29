import { Suspense } from "react";
import { auth } from "@/lib/auth";
import { fetchReports, fetchCategoryOptions } from "@/features/reports/api";
import { ReportFilters } from "@/features/reports/components/report-filters";
import { ReportTable } from "@/features/reports/components/report-table";
import { ReportPagination } from "@/features/reports/components/report-pagination";
import { EmptyState } from "@/components/empty-state";
import { ErrorState } from "@/components/error-state";
import { RetryButton } from "@/components/retry-button";
import { TableLoadingState } from "@/components/loading-state";
import { Inbox } from "lucide-react";
import { PaginatedResponse, ReportCategory, ReportListItem } from "@/features/reports/types";
import { PageHeader } from "@/components/page-header";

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
  const status = params.status && params.status !== "all" ? params.status : undefined;
  const category = params.category || undefined;
  const search = params.search || undefined;

  let res: PaginatedResponse<ReportListItem> | null = null;
  let categories: ReportCategory[] = [];
  let errorMessage: string | null = null;

  try {
    res = await fetchReports(token, {
      page,
      per_page: 10,
      status,
      category,
      q: search,
    });
  } catch (error) {
    errorMessage = error instanceof Error ? error.message : "Gagal memuat daftar laporan dari server.";
  }

  // Kategori untuk dropdown — gagalnya tidak perlu menjatuhkan halaman.
  try {
    categories = await fetchCategoryOptions(token);
  } catch {
    categories = [];
  }

  if (errorMessage) {
    return (
      <div>
        <ReportFilters categories={categories} />
        <ErrorState message={errorMessage} />
        <RetryButton />
      </div>
    );
  }

  if (!res || !res.data || res.data.length === 0) {
    return (
      <div>
        <ReportFilters categories={categories} />
        <EmptyState
          title="Tidak ada laporan"
          description="Belum ada laporan yang masuk atau cocok dengan filter pencarian Anda."
          icon={Inbox}
        />
      </div>
    );
  }

  return (
    <div>
      <ReportFilters categories={categories} />
      <ReportTable reports={res.data} />
      <ReportPagination
        currentPage={res.meta.current_page}
        totalPages={res.meta.last_page}
        total={res.meta.total}
      />
    </div>
  );
}

export default async function ReportsPage(props: PageProps) {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Laporan Masuk"
        subtitle="Daftar laporan masyarakat yang diteruskan ke OPD Anda"
      />
      <Suspense fallback={<TableLoadingState rows={8} />}>
        <ReportListContent searchParams={props.searchParams} />
      </Suspense>
    </div>
  );
}