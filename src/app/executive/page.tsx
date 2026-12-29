import { OverviewLive } from "@/features/executive/components/overview-live";
import { ErrorState } from "@/components/error-state";
import { RetryButton } from "@/components/retry-button";
import { fetchOverview } from "@/features/executive/api";
import type { Overview } from "@/features/executive/types";
import { auth } from "@/lib/auth";

// Gerbang akses ada di proxy.ts.
export default async function ExecutivePage() {
  const session = await auth();

  let data: Overview;
  try {
    data = await fetchOverview(session?.accessToken ?? "");
  } catch (error) {
    return (
      <div className="flex flex-col items-center">
        <ErrorState
          title="Ringkasan gagal dimuat"
          message={error instanceof Error ? error.message : "Server tidak dapat dihubungi."}
        />
        <RetryButton />
      </div>
    );
  }

  return <OverviewLive initial={data} />;
}
