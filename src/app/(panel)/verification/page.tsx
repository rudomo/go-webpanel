import { Suspense } from "react";
import { ClipboardCheck } from "lucide-react";
import { auth } from "@/lib/auth";
import {
  fetchVerificationQueue,
  fetchCategoryOptions,
} from "@/features/reports/api";
import { VerificationQueueTable } from "@/features/reports/components/verification-queue-table";
import { ReportPagination } from "@/features/reports/components/report-pagination";
import { ReportFilters } from "@/features/reports/components/report-filters";
import { ErrorState } from "@/components/error-state";
import { EmptyState } from "@/components/empty-state";
import { RetryButton } from "@/components/retry-button";
import { TableLoadingState } from "@/components/loading-state";
import { PageHeader } from "@/components/page-header";
import { PaginatedResponse, ReportCategory, VerificationQueueItem } from "@/features/reports/types";

type PageProps = {
  searchParams: Promise<{
    page?: string;
    category?: string;
    search?: string;
  }>;
};

async function VerificationQueueContent({ searchParams }: PageProps) {
  const session = await auth();
  const token = session?.accessToken;

  if (!token) {
    return (
      <div className="text-center">
        <ErrorState message="Sesi tidak valid atau telah berakhir. Silakan masuk kembali." />
        <RetryButton />
      </div>
    );
  }

  const params = await searchParams;
  const page = Number(params.page ?? 1);
  const category = params.category || undefined;
  const search = params.search || undefined;

  let res: PaginatedResponse<VerificationQueueItem> | null = null;
  let categories: ReportCategory[] = [];
  let errorMessage: string | null = null;

  try {
    res = await fetchVerificationQueue(token, {
      page,
      per_page: 20,
      category,
      q: search,
    });
  } catch (error) {
    errorMessage = error instanceof Error ? error.message : "Gagal memuat antrean verifikasi dari server.";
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
          icon={ClipboardCheck}
          title="Antrean bersih"
          description="Tidak ada laporan yang menunggu pemeriksaan Anda saat ini."
        />
      </div>
    );
  }

  return (
    <div>
      <ReportFilters categories={categories} />
      <VerificationQueueTable items={res.data} />
      <ReportPagination
        currentPage={res.meta.current_page}
        totalPages={res.meta.last_page}
        total={res.meta.total}
        basePath="/verification"
      />
    </div>
  );
}

export default async function VerificationPage(props: PageProps) {
  return (
    <div className="space-y-6 px-8 py-6">
      <PageHeader
        title="Verifikasi Kabid"
        subtitle="Antrean laporan yang menunggu pemeriksaan Kepala Bidang"
      />
      <Suspense fallback={<TableLoadingState rows={6} />}>
        <VerificationQueueContent searchParams={props.searchParams} />
      </Suspense>
    </div>
  );
}
