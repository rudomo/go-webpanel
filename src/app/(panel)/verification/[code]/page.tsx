import { Suspense } from 'react';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { auth } from '@/lib/auth';
import { readGoAccessContext } from '@/lib/go-access-context';
import { fetchReportDetail } from '@/features/reports/api';
import { ReportDetailView } from '@/features/reports/components/report-detail-view';
import { ErrorState } from '@/components/error-state';
import { RetryButton } from '@/components/retry-button';
import { LoadingState } from '@/components/loading-state';
import { Button } from '@/components/ui/button';
import { ArrowLeft } from 'lucide-react';
import { ReportDetail } from '@/features/reports/types';

type PageProps = {
  params: Promise<{
    code: string;
  }>;
};

async function VerificationDetailContent({ params }: PageProps) {
  const [session, goAccess] = await Promise.all([auth(), readGoAccessContext()]);
  const token = session?.accessToken;

  if (!token) {
    return <ErrorState message="Sesi tidak valid atau telah berakhir. Silakan masuk kembali." />;
  }

  const { code } = await params;

  // Detail laporan tetap dimuat walau /me sesaat tidak terjangkau: hak
  // verifikasi sudah dibawa proxy dari pemeriksaan /me yang sama.
  const detail = await fetchReportDetail(token, code).then(
    (result): { report: ReportDetail | null; errorMessage: string | null } => ({ report: result, errorMessage: null }),
    (error: unknown) => ({
      report: null,
      errorMessage: error instanceof Error ? error.message : 'Gagal memuat detail laporan dari server.',
    }),
  );
  const { report, errorMessage } = detail;

  if (errorMessage) {
    return (
      <div>
        <ErrorState message={errorMessage} />
        <RetryButton />
      </div>
    );
  }

  if (!report) {
    return <ErrorState title="Laporan Tidak Ditemukan" message={`Laporan dengan kode ${code} tidak ditemukan.`} />;
  }

  // Rute ini hanya untuk laporan yang sedang menunggu pemeriksaan Kabid.
  // Setelah disetujui atau dikembalikan, laporan keluar dari antrean — URL
  // langsung atau riwayat peramban dialihkan kembali ke daftar verifikasi.
  if (report.status !== 'awaiting_verification') {
    redirect('/verification');
  }

  // Akses halaman sudah dibatasi proxy hanya untuk reason "jabatan". Tombol
  // tetap mengikuti izin /me; verifikator yang ditunjuk ditambahkan di dalam
  // ReportDetailView. Peran JWT tidak lagi dipakai sebagai fallback.
  return <ReportDetailView report={report} token={token} viewerEmail={session?.user?.email ?? null} viewerName={session?.user?.name ?? null} canVerify={goAccess.canVerify} />;
}

export default async function VerificationDetailPage(props: PageProps) {
  return (
    <div className="space-y-6 px-8 py-6">
      <div className="flex items-center gap-4">
        <Button asChild variant="ghost" size="sm" className="gap-2 rounded-xl">
          <Link href="/verification">
            <ArrowLeft className="size-4" aria-hidden="true" />
            Kembali ke Antrean Verifikasi
          </Link>
        </Button>
      </div>

      <Suspense fallback={<LoadingState />}>
        <VerificationDetailContent params={props.params} />
      </Suspense>
    </div>
  );
}
