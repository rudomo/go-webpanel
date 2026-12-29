import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { MONTH_NAMES } from "../period";
import type { YearlyReport } from "../types";
import { ChartPanel } from "./charts";

// Makin banyak laporan, makin pekat warnanya. Angkanya tetap tertulis, dan
// kepekatan dibatasi supaya teksnya terbaca di mode terang maupun gelap.
export function CategoryHeatmap({ rows }: { rows: YearlyReport["category_by_month"] }) {
  const max = Math.max(0, ...rows.flatMap((row) => row.totals));

  return (
    <ChartPanel title="Kategori per bulan" empty={max === 0 && "Belum ada laporan pada tahun ini."}>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Kategori</TableHead>
            {MONTH_NAMES.map((name) => (
              <TableHead key={name} className="text-center">
                <abbr title={name} className="no-underline">
                  {name.slice(0, 3)}
                </abbr>
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((row, i) => (
            <TableRow key={row.category_id ?? `none-${i}`}>
              <TableCell>{row.name ?? "Tidak diketahui"}</TableCell>
              {MONTH_NAMES.map((name, month) => {
                const total = row.totals[month] ?? 0;
                return (
                  <TableCell key={name} className="p-1 text-center tabular-nums">
                    <span
                      className="block min-w-9 rounded-md py-1.5"
                      style={
                        total
                          ? { background: `color-mix(in srgb, var(--exec-late) ${12 + Math.round((total / max) * 38)}%, transparent)` }
                          : undefined
                      }
                    >
                      {total}
                    </span>
                  </TableCell>
                );
              })}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </ChartPanel>
  );
}
