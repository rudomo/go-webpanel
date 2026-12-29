"use client";

import { Bar, BarChart, CartesianGrid, LabelList, Line, LineChart, XAxis, YAxis } from "recharts";
import {
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";

export type Series = { key: string; label: string; color: string };
// null = belum ada data; grafik garis membiarkannya kosong.
export type Row = Record<string, string | number | null>;

const toConfig = (series: Series[]): ChartConfig =>
  Object.fromEntries(series.map(({ key, label, color }) => [key, { label, color }]));

const truncate = (value: string) => (value.length > 22 ? `${value.slice(0, 21).trimEnd()}…` : value);
const hasValue = (rows: Row[], series: Series[]) =>
  rows.some((row) => series.some(({ key }) => Number(row[key]) > 0));

const LEGEND = <ChartLegendContent className="flex-wrap gap-x-4 gap-y-1" />;

export function ChartPanel({
  title,
  empty,
  className,
  action,
  children,
}: {
  title: string;
  action?: React.ReactNode;
  empty?: string | false;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <Card className={cn("gap-3 rounded-2xl border p-5 shadow-none ring-0", className)}>
      <div className="flex items-center justify-between gap-3">
        <h3 className="font-semibold">{title}</h3>
        {action}
      </div>
      {empty ? <p className="py-10 text-center text-sm text-muted-foreground">{empty}</p> : children}
    </Card>
  );
}

// Batang mendatar, bisa ditumpuk. Nama PD panjang, jadi ditaruh di sumbu Y.
export function RankedBarPanel({
  title,
  rows,
  series,
  empty,
  className,
  max,
  formatValue,
}: {
  title: string;
  rows: Row[];
  series: Series[];
  empty: string;
  // Untuk skala tetap (mis. rating 0–5): batas sumbu dan angka di ujung batang.
  max?: number;
  formatValue?: (value: number) => string;
  className?: string;
}) {
  const legend = series.length > 1;
  return (
    <ChartPanel title={title} className={className} empty={!hasValue(rows, series) && empty}>
      <ChartContainer
        config={toConfig(series)}
        className="aspect-auto w-full [&_.recharts-text]:fill-muted-foreground"
        style={{ height: Math.max(220, rows.length * 34 + (legend ? 80 : 40)) }}
      >
        <BarChart accessibilityLayer data={rows} layout="vertical" margin={{ right: formatValue ? 36 : 12 }}>
          <CartesianGrid horizontal={false} />
          <XAxis type="number" domain={max ? [0, max] : undefined} allowDecimals={false} tickLine={false} axisLine={false} />
          <YAxis
            type="category"
            dataKey="name"
            width={180}
            interval={0}
            tickLine={false}
            axisLine={false}
            tickFormatter={truncate}
          />
          <ChartTooltip content={<ChartTooltipContent />} />
          {legend && <ChartLegend itemSorter={null} content={LEGEND} />}
          {series.map(({ key }) => (
            <Bar key={key} dataKey={key} stackId="total" fill={`var(--color-${key})`} isAnimationActive={false}>
              {formatValue && (
                <LabelList dataKey={key} position="right" formatter={(value) => formatValue(Number(value))} />
              )}
            </Bar>
          ))}
        </BarChart>
      </ChartContainer>
    </ChartPanel>
  );
}

export function DailyPanel({
  title,
  action,
  rows,
  series,
  type,
  empty,
  rates = false,
  yMax,
}: {
  title: string;
  action?: React.ReactNode;
  rows: Row[];
  series: Series[];
  type: "line" | "stacked";
  empty: string;
  // Persentase/rata-rata: nol adalah data, dan titik tunggal harus terlihat.
  rates?: boolean;
  yMax?: number;
}) {
  const axes = (
    <>
      <CartesianGrid vertical={false} />
      <XAxis dataKey="date" tickLine={false} axisLine={false} tickMargin={8} minTickGap={16} />
      <YAxis allowDecimals={false} domain={yMax ? [0, yMax] : undefined} tickLine={false} axisLine={false} width={32} />
      {/* `date` sudah berupa label sumbu; `range` menjelaskan cakupannya. */}
      <ChartTooltip
        content={<ChartTooltipContent labelFormatter={(label, items) => String(items[0]?.payload?.range ?? label)} />}
      />
      {series.length > 1 && <ChartLegend itemSorter={null} content={LEGEND} />}
    </>
  );

  const filled = rates
    ? rows.some((row) => series.some(({ key }) => row[key] != null))
    : hasValue(rows, series);

  return (
    <ChartPanel title={title} action={action} empty={!filled && empty}>
      <ChartContainer config={toConfig(series)} className="aspect-auto h-[300px] w-full [&_.recharts-text]:fill-muted-foreground">
        {type === "line" ? (
          <LineChart accessibilityLayer data={rows} margin={{ right: 12 }}>
            {axes}
            {series.map(({ key }) => (
              <Line key={key} dataKey={key} type="monotone" stroke={`var(--color-${key})`} strokeWidth={2} dot={rates} isAnimationActive={false} />
            ))}
          </LineChart>
        ) : (
          <BarChart accessibilityLayer data={rows}>
            {axes}
            {series.map(({ key }) => (
              <Bar key={key} dataKey={key} stackId="total" fill={`var(--color-${key})`} isAnimationActive={false} />
            ))}
          </BarChart>
        )}
      </ChartContainer>
    </ChartPanel>
  );
}
