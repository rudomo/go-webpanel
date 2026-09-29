"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  XAxis,
  YAxis,
} from "recharts";
import {
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";
import { MONTH_NAMES } from "@/features/dashboard/period";

// Kontainer dan tooltip recharts shadcn sudah memakai var(--chart-*) sehingga
// ikut tema monokrom baru saat scope .theme-preview aktif.

const trendConfig = {
  incoming: { label: "Masuk", color: "var(--chart-1)" },
  resolved: { label: "Selesai", color: "var(--chart-2)" },
} satisfies ChartConfig;

const districtConfig = {
  total: { label: "Laporan", color: "var(--chart-1)" },
} satisfies ChartConfig;

export type TrendPoint = { date: string; incoming: number; resolved: number };
export type DistrictRow = { name: string; total: number };

function shortDate(dateKey: string): string {
  const date = new Date(dateKey);
  if (isNaN(date.getTime())) return dateKey;
  return `${date.getDate()} ${MONTH_NAMES[date.getMonth()].slice(0, 3)}`;
}

// Warna cell diputar dari palet chart agar semua token terlihat di grafik.
const DISTRICT_CELL_COLORS = [
  "var(--chart-1)",
  "var(--chart-2)",
  "var(--chart-3)",
  "var(--chart-4)",
  "var(--chart-5)",
];

export function TrendDemoChart({ items }: { items: TrendPoint[] }) {
  return (
    <ChartContainer
      config={trendConfig}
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
          content={
            <ChartTooltipContent
              labelFormatter={(label: unknown) =>
                label instanceof Date || typeof label === "string"
                  ? shortDate(String(label))
                  : String(label)
              }
            />
          }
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
  );
}

export function DistrictDemoChart({ rows }: { rows: DistrictRow[] }) {
  return (
    <ChartContainer
      config={districtConfig}
      className="mt-2 aspect-auto h-[300px] w-full"
    >
      <BarChart
        accessibilityLayer
        data={rows}
        layout="vertical"
        margin={{ left: -8, right: 12 }}
        barSize={16}
      >
        <CartesianGrid horizontal={false} />
        <XAxis type="number" tickLine={false} axisLine={false} hide />
        <YAxis
          type="category"
          dataKey="name"
          width={96}
          tickLine={false}
          axisLine={false}
          tickMargin={8}
        />
        <ChartTooltip
          cursor={false}
          content={<ChartTooltipContent hideLabel />}
        />
        <Bar dataKey="total" radius={[0, 6, 6, 0]}>
          {rows.map((row) => (
            <Cell
              key={row.name}
              fill={
                DISTRICT_CELL_COLORS[
                  rows.indexOf(row) % DISTRICT_CELL_COLORS.length
                ]
              }
            />
          ))}
        </Bar>
      </BarChart>
    </ChartContainer>
  );
}