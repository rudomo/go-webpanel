import { Suspense } from "react";
import { ClipboardCheck } from "lucide-react";
import { auth } from "@/lib/auth";
import {
  fetchVerificationQueue,
  findSelfAsVerifier,
} from "@/features/reports/api";
import { VerificationQueueTable } from "@/features/reports/components/verification-queue-table";
import { ReportPagination } from "@/features/reports/components/report-pagination";
import { ErrorState } from "@/components/error-state";
import { EmptyState } from "@/components/empty-state";
import { RetryButton } from "@/components/retry-button";
import { TableLoadingState } from "@/components/loading-state";

type PageProps = {
  searchParams: Promise<{ page?: string }>;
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

  // Menu Verifikasi tampil untuk semua petugas — bukan ditebak dari peran di
  // token. Halaman ini yang bertanya ke server: apakah yang login tercatat
  // sebagai pemeriksa? Bila ya, tampilkan antreannya; bila tidak, jelaskan.
  let me;
  try {
    me = await findSelfAsVerifier(token, {
      nip: session.user?.nip ?? null,
      email: session.user?.email ?? null,
    });
  } catch (error) {
    return (
      <div className="text-center">
        <ErrorState
          message={
            error instanceof Error
              ? error.message
              : "Gagal memeriksa status pemeriksa dari server."
          }
        />
        <RetryButton />
      </div>
    );
  }

  if (!me) {
    return (
      <EmptyState
        icon={ClipboardCheck}
        title="Bukan tempat pemeriksaan Anda"
        description="Akun ini tidak tercatat sebagai pemeriksa (Kabid) di perangkat daerah Anda. Bila Anda seharusnya memverifikasi laporan, hubungi admin untuk menetapkannya."
      />
    );
  }

  const params = await searchParams;
  const page = Number(params.page ?? 1);

  let res;
  try {
    res = await fetchVerificationQueue(token, { page, per_page: 20 });
  } catch (error) {
    return (
      <div className="text-center">
        <ErrorState
          message={
            error instanceof Error
              ? error.message
              : "Gagal memuat antrean verifikasi dari server."
          }
        />
        <RetryButton />
      </div>
    );
  }

  if (!res.data || res.data.length === 0) {
    return (
      <EmptyState
        icon={ClipboardCheck}
        title="Antrean bersih"
        description="Tidak ada laporan yang menunggu pemeriksaan Anda saat ini."
      />
    );
  }

  return (
    <>
      <VerificationQueueTable items={res.data} />
      <ReportPagination
        currentPage={res.meta.current_page}
        totalPages={res.meta.last_page}
        total={res.meta.total}
        basePath="/verification"
      />
    </>
  );
}

export default async function VerificationPage(props: PageProps) {
  return (
    <div className="space-y-6">
      <Suspense fallback={<TableLoadingState rows={6} />}>
        <VerificationQueueContent searchParams={props.searchParams} />
      </Suspense>
    </div>
  );
}
