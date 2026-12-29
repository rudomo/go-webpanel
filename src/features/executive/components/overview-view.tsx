import { OPEN_STATUSES } from "../status";
import type { Backlog, Overview } from "../types";
import { RankedBarPanel, type Row } from "./charts";
import { StatCards } from "./stat-cards";
import { OverviewGrid } from "./overview-grid";

const UNKNOWN = "Tidak diketahui";

const statusRows = (items: Backlog[]): Row[] =>
  items.map((item) => ({
    name: item.name ?? UNKNOWN,
    ...Object.fromEntries(OPEN_STATUSES.map(({ key }) => [key, item.by_status?.[key] ?? 0])),
  }));

export function OverviewView({ data, controls }: { data: Overview; controls?: React.ReactNode }) {
  const { summary } = data;
  const lateShare = summary.unresolved > 0 ? Math.round((summary.late / summary.unresolved) * 100) : null;

  const lateRows: Row[] = [...data.unresolved_by_opd]
    .filter((opd) => opd.late > 0)
    .sort((a, b) => b.late - a.late)
    .map((opd) => ({ name: opd.name ?? UNKNOWN, late: opd.late }));

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">Ringkasan Lapor Bunda</h1>
        </div>
        {controls}
      </div>

      <StatCards
        items={[
          { label: "Belum selesai", value: summary.unresolved },
          { label: "Terlambat", value: summary.late, note: lateShare === null ? undefined : `${lateShare}% melewati SLA` },
          ...OPEN_STATUSES.map(({ key, label }) => ({ label, value: summary.by_status?.[key] ?? 0 })),
        ]}
      />

      <RankedBarPanel
        title="Laporan terlambat per Perangkat Daerah"
        rows={lateRows}
        series={[{ key: "late", label: "Laporan terlambat", color: "var(--exec-late)" }]}
        empty="Tidak ada laporan yang terlambat."
      />

      <OverviewGrid daily={data.daily} points={data.category_trend}>
        <RankedBarPanel
          title="Belum selesai per Perangkat Daerah"
          rows={statusRows(data.unresolved_by_opd)}
          series={OPEN_STATUSES}
          empty="Semua laporan sudah selesai."
        />
        <RankedBarPanel
          title="Belum selesai per Kategori"
          rows={statusRows(data.unresolved_by_category)}
          series={OPEN_STATUSES}
          empty="Semua laporan sudah selesai."
        />
      </OverviewGrid>
    </div>
  );
}
