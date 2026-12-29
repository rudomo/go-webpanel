"use client";

import { Cell, Pie, PieChart } from "recharts";
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart";
import type { SlaStats } from "../types";
import { ChartPanel } from "./charts";

const PARTS: { key: keyof SlaStats; label: string; color: string }[] = [
  { key: "resolved_on_time", label: "Selesai tepat waktu", color: "var(--exec-series-4)" },
  { key: "resolved_late", label: "Selesai terlambat", color: "var(--exec-series-2)" },
  { key: "open_within_sla", label: "Proses dalam SLA", color: "var(--exec-series-3)" },
  { key: "open_late", label: "Proses terlambat", color: "var(--exec-late)" },
];

export function SlaPanel({ sla }: { sla: SlaStats | null }) {
  const rows = PARTS.map((part) => ({ ...part, value: sla?.[part.key] ?? 0 }));
  const total = rows.reduce((sum, row) => sum + row.value, 0);

  return (
    <ChartPanel title="Kepatuhan SLA" empty={total === 0 && "Belum ada laporan pada bulan ini."}>
      <ChartContainer
        config={Object.fromEntries(rows.map(({ key, label, color }) => [key, { label, color }]))}
        className="aspect-auto h-[220px] w-full"
      >
        <PieChart accessibilityLayer>
          <ChartTooltip content={<ChartTooltipContent hideLabel nameKey="key" />} />
          <Pie data={rows} dataKey="value" nameKey="key" innerRadius={60} outerRadius={95} isAnimationActive={false}>
            {rows.map(({ key, color }) => (
              <Cell key={key} fill={color} />
            ))}
          </Pie>
        </PieChart>
      </ChartContainer>
      {/* Angka ditulis di samping warna supaya terbaca tanpa mengandalkan warna. */}
      <ul className="grid gap-2 text-sm sm:grid-cols-2">
        {rows.map(({ key, label, color, value }) => (
          <li key={key} className="flex items-center gap-2">
            <span aria-hidden className="size-2.5 shrink-0 rounded-sm" style={{ background: color }} />
            <span className="text-muted-foreground">{label}</span>
            <span className="ml-auto font-semibold">{value}</span>
          </li>
        ))}
      </ul>
    </ChartPanel>
  );
}
