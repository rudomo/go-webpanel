import { Suspense } from "react";
import { auth } from "@/lib/auth";
import { fetchReports } from "@/features/reports/api";
import { ReportFilters } from "@/features/reports/components/report-filters";
import { ReportTable } from "@/features/reports/components/report-table";
import { ReportPagination } from "@/features/reports/components/report-pagination";
import { EmptyState } from "@/components/empty-state";
import { ErrorState } from "@/components/error-state";
import { TableLoadingState } from "@/components/loading-state";
import { Inbox } from "lucide-react";
import { PaginatedResponse, ReportListItem } from "@/features/reports/types";

type PageProps = {
  searchParams: Promise<{
    page?: string;
    status?: string;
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
  const search = params.search || undefined;

  let res: PaginatedResponse<ReportListItem> | null = null;
  let errorMessage: string | null = null;

  try {
    res = await fetchReports(token, {
      page,
      per_page: 10,
      status,
      search,
    });
  } catch (error) {
    errorMessage = error instanceof Error ? error.message : "Gagal memuat daftar laporan dari server.";
  }

  if (errorMessage) {
    return (
      <div>
        <ReportFilters />
        <ErrorState message={errorMessage} />
      </div>
    );
  }

  if (!res || !res.data || res.data.length === 0) {
    return (
      <div>
        <ReportFilters />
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
      <ReportFilters />
      <ReportTable reports={res.data} />
      <ReportPagination
        currentPage={res.meta.current_page}
        totalPages={res.meta.last_page}
        total={res.meta.total}
      />
    </div>
  );
}

export default async function InboxPage(props: PageProps) {
  return (
    <div className="space-y-6">
      <Suspense fallback={<TableLoadingState rows={8} />}>
        <ReportListContent searchParams={props.searchParams} />
      </Suspense>
    </div>
  );
}
