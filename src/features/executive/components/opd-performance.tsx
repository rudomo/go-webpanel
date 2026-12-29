"use client";

import { formatDecimal } from "../format";
import { unresolvedCount } from "../stats";
import type { OpdStats } from "../types";
import { RankedBarPanel } from "./charts";

const UNKNOWN = "Tidak diketahui";

// Ketiga bagian batang tidak saling tumpang tindih: "selesai terlambat"
// dikeluarkan dari "selesai" supaya tidak terhitung dua kali.
export function OpdPerformance({ rows }: { rows: OpdStats[] }) {
  const progress = rows
    .map((row) => ({
      name: row.name ?? UNKNOWN,
      on_time: row.resolved - row.resolved_late,
      late: row.resolved_late,
      open: unresolvedCount(row),
    }))
    .filter((row) => row.on_time + row.late + row.open > 0)
    .sort((a, b) => b.on_time + b.late + b.open - (a.on_time + a.late + a.open));

  // PD tanpa penilaian warga tidak digambar — kosong bukan berarti nol.
  const ratings = rows
    .filter((row) => row.rating != null)
    .map((row) => ({ name: row.name ?? UNKNOWN, rating: row.rating }))
    .sort((a, b) => Number(b.rating) - Number(a.rating));

  return (
    <div className="grid gap-4 xl:grid-cols-2">
      <RankedBarPanel
        title="Kinerja Perangkat Daerah"
        rows={progress}
        series={[
          { key: "on_time", label: "Selesai tepat waktu", color: "var(--exec-series-4)" },
          { key: "late", label: "Selesai terlambat", color: "var(--exec-late)" },
          { key: "open", label: "Belum selesai", color: "var(--exec-series-2)" },
        ]}
        empty="Belum ada laporan pada bulan ini."
      />
      <RankedBarPanel
        title="Rating Perangkat Daerah (skala 5)"
        rows={ratings}
        series={[{ key: "rating", label: "Rating", color: "var(--exec-series-3)" }]}
        max={5}
        formatValue={formatDecimal}
        empty="Belum ada penilaian warga pada bulan ini."
      />
    </div>
  );
}
