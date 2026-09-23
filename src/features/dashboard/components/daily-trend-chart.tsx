"use client";

import { CartesianGrid, Line, LineChart, XAxis, YAxis } from "recharts";
import {
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";
import type { DailyTrendPoint } from "../types";
import { MONTH_NAMES } from "../period";

// ⚠️ Dua garis, bukan tiga. Garis "Lewat Batas Waktu" dihapus saat tren
// harian pindah ke server: `daily_trend` mengirim `incoming` dan `resolved`
// saja. Laporan yang lewat batas tetap terlihat — sebagai angka di kartu
// ringkasan dan sebagai daftar di panel Perlu Perhatian, keduanya berdasarkan
// keadaan HARI INI. Menggambarnya sebagai tren harian justru menyesatkan:
// status telat berubah seiring waktu, jadi grafiknya akan berbeda tiap kali
// dibuka untuk hari yang sama.
const chartConfig = {
  incoming: {
    label: "Masuk",
    color: "var(--chart-1)",
  },
  resolved: {
    label: "Selesai",
    color: "var(--chart-2)",
  },
} satisfies ChartConfig;

function shortDate(dateKey: string): string {
  const date = new Date(dateKey);
  if (isNaN(date.getTime())) return dateKey;
  return `${date.getDate()} ${MONTH_NAMES[date.getMonth()].slice(0, 3)}`;
}

function fullDate(label: unknown): string {
  const date = new Date(String(label));
  if (isNaN(date.getTime())) return String(label);
  return `${date.getDate()} ${MONTH_NAMES[date.getMonth()]} ${date.getFullYear()}`;
}

export function DailyTrendChart({ items }: { items: DailyTrendPoint[] }) {
  const hasActivity = items.some(
    (point) => point.incoming > 0 || point.resolved > 0,
  );

  const first = items[0]?.date;
  const last = items[items.length - 1]?.date;

  return (
    <section
      aria-label="Perkembangan harian laporan"
      className="rounded-2xl border bg-card p-4 shadow-xs"
    >
      <h2 className="text-sm font-extrabold">Perkembangan Harian</h2>
      <p className="mt-0.5 text-xs text-muted-foreground">
        {first && last
          ? `Laporan masuk, selesai dikerjakan, dan lewat batas waktu — ${shortDate(first)} s.d. ${shortDate(last)}`
          : "Laporan masuk, selesai dikerjakan, dan lewat batas waktu"}
      </p>

      {!hasActivity ? (
        <p className="py-8 text-center text-sm text-muted-foreground">
          Belum ada aktivitas laporan pada rentang ini.
        </p>
      ) : (
        <ChartContainer
          config={chartConfig}
          className="mt-2 aspect-auto h-[260px] w-full"
        >
          <LineChart accessibilityLayer data={items} margin={{ left: -24, right: 12 }}>
            <CartesianGrid vertical={false} />
            <XAxis
              dataKey="date"
              tickLine={false}
              axisLine={false}
              tickMargin={8}
              minTickGap={28}
              tickFormatter={shortDate}
            />
            <YAxis allowDecimals={false} tickLine={false} axisLine={false} width={44} />
            <ChartTooltip
              content={<ChartTooltipContent labelFormatter={fullDate} />}
            />
            <ChartLegend content={<ChartLegendContent />} />
            <Line
              dataKey="incoming"
              type="monotone"
              stroke="var(--color-incoming)"
              strokeWidth={2}
              dot={false}
            />
            <Line
              dataKey="resolved"
              type="monotone"
              stroke="var(--color-resolved)"
              strokeWidth={2}
              dot={false}
            />
          </LineChart>
        </ChartContainer>
      )}
    </section>
  );
}
