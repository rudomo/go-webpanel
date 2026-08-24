import { Suspense } from "react";
import { Inbox } from "lucide-react";
import { auth } from "@/lib/auth";
import { ErrorState } from "@/components/error-state";
import { EmptyState } from "@/components/empty-state";
import { RetryButton } from "@/components/retry-button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  buildAttentionList,
  buildMapPoints,
  buildOpdPerformance,
  buildSummary,
  buildTopIssues,
  fetchAllReports,
  filterByPeriod,
} from "@/features/dashboard/api";
import { parsePeriod, periodLabel } from "@/features/dashboard/period";
import { AttentionList } from "@/features/dashboard/components/attention-list";
import { DistributionMapSection } from "@/features/dashboard/components/distribution-map";
import { OpdPerformance } from "@/features/dashboard/components/opd-performance";
import { PeriodFilter } from "@/features/dashboard/components/period-filter";
import { SummaryCards } from "@/features/dashboard/components/summary-cards";
import { TopIssues } from "@/features/dashboard/components/top-issues";

type PageProps = {
  searchParams: Promise<{ periode?: string }>;
};

function DashboardSkeleton() {
  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <Skeleton className="h-9 w-[240px] rounded-xl" />
      </div>
      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-28 rounded-2xl" />
        ))}
      </div>
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-5">
        <Skeleton className="h-[420px] rounded-2xl xl:col-span-3" />
        <Skeleton className="h-[420px] rounded-2xl xl:col-span-2" />
      </div>
    </div>
  );
}

async function DashboardContent({ searchParams }: PageProps) {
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
  const period = parsePeriod(params.periode);

  let reports;
  try {
    // Satu kali ambil semua, lalu dipotong periode dan diagregasi di sini —
    // server belum menyediakan endpoint statistik.
    reports = await fetchAllReports(token);
  } catch (error) {
    return (
      <div className="text-center">
        <ErrorState
          message={
            error instanceof Error
              ? error.message
              : "Gagal memuat data dashboard dari server."
          }
        />
        <RetryButton />
      </div>
    );
  }

  const periodReports = filterByPeriod(reports, period);

  if (periodReports.length === 0) {
    return (
      <>
        <PeriodToolbar period={period} />
        <EmptyState
          icon={Inbox}
          title="Tidak ada laporan pada periode ini"
          description={`Belum ada laporan masuk pada ${periodLabel(period)}. Coba pilih periode lain.`}
        />
      </>
    );
  }

  return (
    <>
      <PeriodToolbar period={period} />

      <div className="space-y-4">
        <SummaryCards summary={buildSummary(periodReports, reports, period)} />

        <div className="grid grid-cols-1 gap-4 xl:grid-cols-5">
          <div className="xl:col-span-3">
            <DistributionMapSection points={buildMapPoints(periodReports)} />
          </div>
          <div className="xl:col-span-2">
            <OpdPerformance items={buildOpdPerformance(periodReports)} />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 xl:grid-cols-5">
          <div className="xl:col-span-3">
            <AttentionList items={buildAttentionList(periodReports)} />
          </div>
          <div className="xl:col-span-2">
            <TopIssues issues={buildTopIssues(periodReports)} />
          </div>
        </div>
      </div>
    </>
  );
}

// Penyaring periode terpisah agar bisa memakai useSearchParams dalam Suspense.
function PeriodToolbar({ period }: { period: string }) {
  return (
    <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
      <p className="text-sm text-muted-foreground">
        Periode:{" "}
        <span className="font-semibold text-foreground">
          {periodLabel(period)}
        </span>
      </p>
      <PeriodFilter />
    </div>
  );
}

export default async function CountyDashboardPage(props: PageProps) {
  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <DashboardContent searchParams={props.searchParams} />
    </Suspense>
  );
}
