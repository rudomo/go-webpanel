import { Suspense } from 'react';
import { Inbox } from 'lucide-react';
import { auth } from '@/lib/auth';
import { ErrorState } from '@/components/error-state';
import { EmptyState } from '@/components/empty-state';
import { RetryButton } from '@/components/retry-button';
import { Skeleton } from '@/components/ui/skeleton';
import { fetchDashboard } from '@/features/dashboard/api';
import { parsePeriod, periodLabel } from '@/features/dashboard/period';
import { AttentionList } from '@/features/dashboard/components/attention-list';
import { DailyTrendChart } from '@/features/dashboard/components/daily-trend-chart';
import { DistributionMapSection } from '@/features/dashboard/components/distribution-map';
import { PeriodFilter } from '@/features/dashboard/components/period-filter';
import { SummaryCards } from '@/features/dashboard/components/summary-cards';
import { TopIssues } from '@/features/dashboard/components/top-issues';

type PageProps = {
  searchParams: Promise<{ period?: string }>;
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
      <Skeleton className="h-[360px] rounded-2xl" />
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
  const period = parsePeriod(params.period);

  let data;
  try {
    data = await fetchDashboard(token, period);
  } catch (error) {
    return (
      <div className="text-center">
        <ErrorState message={error instanceof Error ? error.message : 'Gagal memuat data dashboard dari server.'} />
        <RetryButton />
      </div>
    );
  }

  if (data.total === 0) {
    return (
      <>
        <PeriodToolbar period={period} />
        <EmptyState icon={Inbox} title="Tidak ada laporan pada periode ini" description={`Belum ada laporan masuk pada ${periodLabel(period)}. Coba pilih periode lain.`} />
      </>
    );
  }

  return (
    <>
      <PeriodToolbar period={period} />

      <div className="space-y-4">
        <SummaryCards summary={data} />

        {/* Peta menentukan tinggi baris; dua kotak kanan masing-masing setengahnya,
            isi yang melebihi kotak menggulir secara vertikal. */}
        <div className="grid grid-cols-1 gap-4 xl:grid-cols-5 xl:grid-rows-[repeat(2,minmax(0,1fr))]">
          <div className="xl:col-span-3 xl:row-span-2 xl:min-h-0">
            <DistributionMapSection points={data.map_points} />
          </div>
          <div className="xl:col-span-2 xl:min-h-0">
            <TopIssues issues={data.top_categories} />
          </div>
          <div className="xl:col-span-2 xl:min-h-0">
            <AttentionList items={data.attention} />
          </div>
        </div>

        <DailyTrendChart items={data.daily_trend} />
      </div>
    </>
  );
}

// Penyaring periode terpisah agar bisa memakai useSearchParams dalam Suspense.
function PeriodToolbar({ period }: { period: string }) {
  return (
    <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
      <div>
        <p className="text-sm text-muted-foreground">
          Periode: <span className="font-semibold text-foreground">{periodLabel(period)}</span>
        </p>
      </div>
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
