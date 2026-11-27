import { Suspense } from 'react';
import { Inbox, LayoutDashboard } from 'lucide-react';
import { auth } from '@/lib/auth';
import { readGoAccessContext } from '@/lib/go-access-context';
import { ErrorState } from '@/components/error-state';
import { EmptyState } from '@/components/empty-state';
import { RetryButton } from '@/components/retry-button';
import { Skeleton } from '@/components/ui/skeleton';
import { fetchDashboard, fetchOwnReportPoints, type ReportPointResult } from '@/features/dashboard/api';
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

async function DashboardContent({ searchParams, showReports }: PageProps & { showReports: boolean }) {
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

  // Lapisan kedua peta: koordinat laporan milik OPD pemakai.
  //
  // 📌 Server Component, jadi token staf tidak pernah sampai ke peramban dan
  // daftar laporan tidak ikut terunduh ke perangkat petugas. Kegagalannya
  // ditelan: peta agregat per kecamatan tetap informatif tanpanya.
  let own: ReportPointResult = { points: [], scanned: 0, truncated: false, opdName: null };
  try {
    own = await fetchOwnReportPoints(token, period);
  } catch {
    // Lihat catatan di atas.
  }

  if (data.total === 0) {
    return (
      <>
        <DashboardHero period={period} />
        <EmptyState icon={Inbox} title="Tidak ada laporan pada periode ini" description={`Belum ada laporan masuk pada ${periodLabel(period)}. Coba pilih periode lain.`} />
      </>
    );
  }

  return (
    <>
      <DashboardHero period={period} />

      <div className="space-y-4">
        <SummaryCards summary={data} />

        {/* Peta menentukan tinggi baris; dua kotak kanan masing-masing setengahnya,
            isi yang melebihi kotak menggulir secara vertikal. */}
        <div className="grid grid-cols-1 gap-4 xl:grid-cols-5 xl:grid-rows-[repeat(2,minmax(0,1fr))]">
          <div className="xl:col-span-3 xl:row-span-2 xl:min-h-0">
            <DistributionMapSection
              points={data.map_points}
              reportPoints={own.points}
              truncated={own.truncated}
              opdName={own.opdName}
              showReports={showReports}
            />
          </div>
          <div className="xl:col-span-2 xl:min-h-0">
            <TopIssues issues={data.top_categories} />
          </div>
          <div className="xl:col-span-2 xl:min-h-0">
            <AttentionList items={data.attention} showReports={showReports} />
          </div>
        </div>

        <DailyTrendChart items={data.daily_trend} />
      </div>
    </>
  );
}

// Hero dashboard — penanda halaman sekaligus penampung penyaring periode.
// Aksesori dekoratifnya hanya token warna, jadi ikut mode terang/gelap.
function DashboardHero({ period }: { period: string }) {
  return (
    <header className="relative mb-6 overflow-hidden rounded-2xl border bg-card shadow-xs">
      {/* Glow lembut dari pojok — dekorasi murni, mengikuti token tema. */}
      <div aria-hidden="true" className="pointer-events-none absolute -right-20 -top-24 size-72 rounded-full bg-primary/10 blur-3xl" />
      <div aria-hidden="true" className="pointer-events-none absolute -bottom-28 -left-16 size-64 rounded-full bg-chart-2/10 blur-3xl" />

      <div className="relative flex flex-wrap items-end justify-between gap-4 p-5 sm:p-6">
        <div className="min-w-0">
          <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-primary">
            <LayoutDashboard className="size-3.5" aria-hidden="true" />
            Ringkasan Kabupaten
          </p>
          <h1 className="mt-2 text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            Dashboard Kabupaten
          </h1>
          <p className="mt-1.5 max-w-xl text-sm text-muted-foreground">
            Pantauan kinerja penanganan laporan pada periode{' '}
            <span className="font-semibold text-foreground">{periodLabel(period)}</span>.
          </p>
        </div>

        <PeriodFilter />
      </div>
    </header>
  );
}

export default async function CountyDashboardPage(props: PageProps) {
  const goAccess = await readGoAccessContext();

  return (
    <div className="px-8 py-6">
      <Suspense fallback={<DashboardSkeleton />}>
        <DashboardContent
          searchParams={props.searchParams}
          showReports={goAccess.byRole}
        />
      </Suspense>
    </div>
  );
}