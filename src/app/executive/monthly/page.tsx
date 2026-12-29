import { ErrorState } from "@/components/error-state";
import { RetryButton } from "@/components/retry-button";
import { fetchMonthly } from "@/features/executive/api";
import { MonthlyView } from "@/features/executive/components/monthly-view";
import { PeriodFrame } from "@/features/executive/components/period-frame";
import { availableMonths, monthLabel, todayWib } from "@/features/executive/period";
import type { MonthlyReport } from "@/features/executive/types";
import { auth } from "@/lib/auth";

// Gerbang akses ada di proxy.ts.
export default async function MonthlyPage({ searchParams }: { searchParams: Promise<{ month?: string | string[] }> }) {
  const session = await auth();
  const today = todayWib();
  const months = availableMonths(today);
  const requested = (await searchParams).month;
  const month = typeof requested === "string" && months.includes(requested) ? requested : months[0];

  let data: MonthlyReport | null = null;
  let message = "";
  try {
    data = await fetchMonthly(session?.accessToken ?? "", month);
  } catch (error) {
    message = error instanceof Error ? error.message : "Server tidak dapat dihubungi.";
  }

  return (
    <PeriodFrame
      title="Laporan Bulanan Lapor Bunda"
      param="month"
      value={month}
      options={months.map((value) => ({ value, label: monthLabel(value) }))}
    >
      {data ? (
        <MonthlyView data={data} today={today} />
      ) : (
        <div className="flex flex-col items-center">
          <ErrorState title="Laporan bulanan gagal dimuat" message={message} />
          <RetryButton />
        </div>
      )}
    </PeriodFrame>
  );
}
