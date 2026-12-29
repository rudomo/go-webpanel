import { formatDecimal, formatPercent } from "../format";
import { MONTH_NAMES } from "../period";
import { change, previousValue, unresolvedCount } from "../stats";
import type { YearlyReport } from "../types";
import { CategoryHeatmap } from "./category-heatmap";
import { DailyPanel } from "./charts";
import { OpdTable } from "./opd-table";
import { StatCards } from "./stat-cards";

const PERIOD = "tahun lalu";
const EMPTY = "Belum ada laporan pada tahun ini.";

export function YearlyView({ data }: { data: YearlyReport }) {
  const { current, previous } = data.summary;
  const months = data.months ?? [];

  // Dijumlahkan per bulan, bukan dari total setahun, supaya pembulatan rasio
  // tidak menggeser angkanya.
  const open = months.reduce((sum, month) => sum + unresolvedCount(month), 0);

  const rows = months.map((month) => {
    const name = MONTH_NAMES[Number(month.month.slice(5, 7)) - 1];
    return {
      date: name.slice(0, 3),
      range: `${name} ${data.year}`,
      received: month.received,
      on_time: month.on_time_pct,
      response: month.avg_response_hours,
      resolution: month.avg_resolution_hours,
    };
  });

  return (
    <>
      <StatCards
        items={[
          { label: "Masuk", value: current.received, note: change(current.received, previous?.received, PERIOD) },
          { label: "Selesai", value: current.resolved, note: change(current.resolved, previous?.resolved, PERIOD) },
          { label: "Belum selesai", value: open, note: "dari laporan masuk" },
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
        title="Laporan masuk per bulan"
        type="stacked"
        rows={rows}
        series={[{ key: "received", label: "Masuk", color: "var(--exec-series-1)" }]}
        empty={EMPTY}
      />

      <div className="grid gap-4 xl:grid-cols-2">
        <DailyPanel
          title="Persentase tepat waktu"
          type="line"
          rates
          yMax={100}
          rows={rows}
          series={[{ key: "on_time", label: "% tepat waktu", color: "var(--exec-series-4)" }]}
          empty="Belum ada laporan selesai pada tahun ini."
        />
        <DailyPanel
          title="Rata-rata waktu (jam)"
          type="line"
          rates
          rows={rows}
          series={[
            { key: "response", label: "Respons", color: "var(--exec-series-3)" },
            { key: "resolution", label: "Penyelesaian", color: "var(--exec-series-2)" },
          ]}
          empty="Belum ada data waktu pada tahun ini."
        />
      </div>

      <CategoryHeatmap rows={data.category_by_month ?? []} />

      <OpdTable rows={data.opd ?? []} title="Peringkat Perangkat Daerah" empty={EMPTY} />
    </>
  );
}
