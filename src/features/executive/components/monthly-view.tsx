import { formatDecimal, formatPercent } from "../format";
import { MONTH_NAMES } from "../period";
import { change, previousValue } from "../stats";
import type { MonthlyReport } from "../types";
import { DailyPanel, RankedBarPanel } from "./charts";
import { OpdPerformance } from "./opd-performance";
import { SlaPanel } from "./sla-panel";
import { StatCards } from "./stat-cards";

const TOP = 10;
const PERIOD = "bulan lalu";
export function MonthlyView({ data, today }: { data: MonthlyReport; today: string }) {
  const { current, previous } = data.summary;
  const monthName = MONTH_NAMES[Number(data.month.slice(5, 7)) - 1];

  // Laporan yang masuk bulan ini dan sampai sekarang belum selesai. Server tidak
  // mengirim angka bulan lalu, jadi pembandingnya diganti jumlah yang terlambat.
  const open = data.sla ? data.sla.open_within_sla + data.sla.open_late : null;

  // Server mengirim semua hari dalam bulan; hari yang belum tiba dibuang supaya
  // garis tidak jatuh ke nol.
  const daily = (data.daily ?? [])
    .filter(({ date }) => date <= today)
    .map(({ date, received }) => ({
      date: String(Number(date.slice(8, 10))),
      range: `${Number(date.slice(8, 10))} ${monthName} ${date.slice(0, 4)}`,
      received,
    }));

  const categories = [...(data.categories ?? [])]
    .filter((category) => category.current > 0)
    .sort((a, b) => b.current - a.current)
    .slice(0, TOP)
    .map((category) => ({ name: category.name ?? "Tidak diketahui", current: category.current }));

  const villages = [...(data.villages ?? [])]
    .sort((a, b) => b.total - a.total)
    .slice(0, TOP)
    .map((village) => ({ name: village.name ?? "Tidak diketahui", total: village.total }));

  return (
    <>
      <StatCards
        items={[
          { label: "Masuk", value: current.received, note: change(current.received, previous?.received, PERIOD) },
          { label: "Selesai", value: current.resolved, note: change(current.resolved, previous?.resolved, PERIOD) },
          {
            label: "Belum selesai",
            value: open ?? "-",
            note: data.sla ? `${data.sla.open_late} terlambat` : undefined,
          },
          {
            label: "Rasio selesai",
            value: formatPercent(current.resolution_rate),
            note: previousValue(previous?.resolution_rate, PERIOD, formatPercent),
          },
          {
            label: "Selesai Terlambat",
            value: current.resolved_late,
            note: change(current.resolved_late, previous?.resolved_late, PERIOD),
          },
          { label: "Rating", value: formatDecimal(current.rating), note: previousValue(previous?.rating, PERIOD, formatDecimal) },
        ]}
      />

      <DailyPanel
        title="Laporan masuk per hari"
        type="line"
        rows={daily}
        series={[{ key: "received", label: "Masuk", color: "var(--exec-series-1)" }]}
        empty="Belum ada laporan pada bulan ini."
      />

      <div className="grid gap-4 xl:grid-cols-2">
        <SlaPanel sla={data.sla} />
        <RankedBarPanel
          title="Kategori teratas"
          rows={categories}
          series={[{ key: "current", label: "Laporan", color: "var(--exec-series-1)" }]}
          empty="Belum ada laporan pada bulan ini."
        />
      </div>

      <OpdPerformance rows={data.opd ?? []} />

      <RankedBarPanel
        title="10 desa/kelurahan terbanyak"
        rows={villages}
        series={[{ key: "total", label: "Laporan", color: "var(--exec-series-1)" }]}
        empty="Belum ada laporan dengan lokasi desa pada bulan ini."
      />
    </>
  );
}
