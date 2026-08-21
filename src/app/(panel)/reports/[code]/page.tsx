import { Suspense } from "react";
import Link from "next/link";
import { auth } from "@/lib/auth";
import { fetchReportDetail } from "@/features/reports/api";
import { ReportDetailView } from "@/features/reports/components/report-detail-view";
import { ErrorState } from "@/components/error-state";
import { LoadingState } from "@/components/loading-state";
import { Button } from "@/components/ui/button";
import { ArrowLeft } from "lucide-react";
import { ReportDetail } from "@/features/reports/types";

type PageProps = {
  params: Promise<{
    code: string;
  }>;
};

async function ReportDetailContent({ params }: PageProps) {
  const session = await auth();
  const token = session?.accessToken;

  if (!token) {
    return <ErrorState message="Sesi tidak valid atau telah berakhir. Silakan masuk kembali." />;
  }

  const { code } = await params;

  let report: ReportDetail | null = null;
  let errorMessage: string | null = null;

  try {
    report = await fetchReportDetail(token, code);
  } catch (error) {
    errorMessage = error instanceof Error ? error.message : "Gagal memuat detail laporan dari server.";
  }

  if (errorMessage) {
    return <ErrorState message={errorMessage} />;
  }

  if (!report) {
    return <ErrorState title="Laporan Tidak Ditemukan" message={`Laporan dengan kode ${code} tidak ditemukan.`} />;
  }

  return <ReportDetailView report={report} token={token} />;
}

export default async function ReportDetailPage(props: PageProps) {
  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Button asChild variant="ghost" size="sm" className="gap-2 rounded-xl">
          <Link href="/">
            <ArrowLeft className="size-4" />
            Kembali ke Kotak Masuk
          </Link>
        </Button>
      </div>

      <Suspense fallback={<LoadingState />}>
        <ReportDetailContent params={props.params} />
      </Suspense>
    </div>
  );
}
