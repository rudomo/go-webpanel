import { ErrorState } from "@/components/error-state";
import { RetryButton } from "@/components/retry-button";
import { fetchYearly } from "@/features/executive/api";
import { PeriodFrame } from "@/features/executive/components/period-frame";
import { YearlyView } from "@/features/executive/components/yearly-view";
import { availableYears } from "@/features/executive/period";
import type { YearlyReport } from "@/features/executive/types";
import { auth } from "@/lib/auth";

// Gerbang akses ada di proxy.ts.
export default async function YearlyPage({ searchParams }: { searchParams: Promise<{ year?: string | string[] }> }) {
  const session = await auth();
  const years = availableYears();
  const requested = (await searchParams).year;
  const year = typeof requested === "string" && years.includes(requested) ? requested : years[0];

  let data: YearlyReport | null = null;
  let message = "";
  try {
    data = await fetchYearly(session?.accessToken ?? "", year);
  } catch (error) {
    message = error instanceof Error ? error.message : "Server tidak dapat dihubungi.";
  }

  return (
    <PeriodFrame
      title="Laporan Tahunan Lapor Bunda"
      param="year"
      value={year}
      options={years.map((value) => ({ value, label: value }))}
    >
      {data ? (
        <YearlyView data={data} />
      ) : (
        <div className="flex flex-col items-center">
          <ErrorState title="Laporan tahunan gagal dimuat" message={message} />
          <RetryButton />
        </div>
      )}
    </PeriodFrame>
  );
}
