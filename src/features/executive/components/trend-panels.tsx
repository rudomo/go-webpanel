"use client";

import { useState } from "react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import type { CategoryTrendPoint, DailyReceived } from "../types";
import { DailyPanel, type Row, type Series } from "./charts";

// Server mengirim maksimal 90 hari; rentang yang lebih pendek dipotong di sini
// sehingga pindah rentang tidak perlu memuat ulang halaman.
const RANGES = [15, 30, 60, 90];
const CATEGORY_COLORS = 8;
// Mulai rentang ini batang harian terlalu rapat, jadi bisa dikelompokkan.
const GROUPABLE_FROM = 60;

type Group = "day" | "week" | "month";
const GROUP_LABEL: Record<Group, string> = { day: "Hari", week: "Minggu", month: "Bulan" };
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];

// `date` = label sumbu, `range` = judul tooltip, `dates` = hari yang dijumlahkan.
type Bucket = { date: string; range: string; dates: string[] };

// "2026-12-29" → "29/12". Dipotong dari teks supaya zona waktu peramban tidak
// menggeser tanggal.
const shortDate = (value: string) => `${value.slice(8, 10)}/${value.slice(5, 7)}`;

// Senin pada minggu tanggal tersebut.
function weekStart(value: string) {
  const date = new Date(`${value}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() - ((date.getUTCDay() + 6) % 7));
  return date.toISOString().slice(0, 10);
}

// Minggu dan bulan di ujung rentang bisa tidak penuh, karena itu tooltip
// menyebut tanggal yang benar-benar terhitung.
function bucketize(daily: DailyReceived[], group: Group): Bucket[] {
  const groups = new Map<string, string[]>();
  for (const { date } of daily) {
    const key = group === "week" ? weekStart(date) : group === "month" ? date.slice(0, 7) : date;
    const dates = groups.get(key);
    if (dates) dates.push(date);
    else groups.set(key, [date]);
  }

  return [...groups.values()].map((dates) => {
    const first = dates[0];
    const last = dates[dates.length - 1];
    const span = first === last ? shortDate(first) : `${shortDate(first)} – ${shortDate(last)}`;
    if (group !== "month") return { date: shortDate(first), range: span, dates };
    const month = MONTHS[Number(first.slice(5, 7)) - 1];
    return { date: month, range: `${month} ${first.slice(0, 4)} (${span})`, dates };
  });
}

function useRange() {
  const [days, setDays] = useState(RANGES[0]);
  const [group, setGroup] = useState<Group>("week");
  const groupable = days >= GROUPABLE_FROM;
  return { days, setDays, group, setGroup, groupable, activeGroup: groupable ? group : ("day" as Group) };
}

function RangeControls({
  name,
  range,
  extra,
}: {
  name: string;
  range: ReturnType<typeof useRange>;
  extra?: React.ReactNode;
}) {
  return (
    <div className="flex shrink-0 gap-2">
      {range.groupable && (
        <Select value={range.group} onValueChange={(next) => range.setGroup(next as Group)}>
          <SelectTrigger aria-label={`Pengelompokan ${name}`} className="min-h-11 md:min-h-9">
            <SelectValue />
          </SelectTrigger>
          <SelectContent position="popper" align="end">
            {Object.entries(GROUP_LABEL).map(([value, label]) => (
              <SelectItem key={value} value={value}>
                {label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}
      <RangeSelect label={`Rentang ${name}`} value={range.days} onChange={range.setDays} />
      {extra}
    </div>
  );
}

function RangeSelect({ label, value, onChange }: { label: string; value: number; onChange: (days: number) => void }) {
  return (
    <Select value={String(value)} onValueChange={(next) => onChange(Number(next))}>
      <SelectTrigger aria-label={label} className="min-h-11 md:min-h-9">
        <SelectValue />
      </SelectTrigger>
      <SelectContent position="popper" align="end">
        {RANGES.map((days) => (
          <SelectItem key={days} value={String(days)}>
            {days} hari
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

// Kategori terbanyak pada rentang terpilih diberi warna sendiri, sisanya
// digabung "Lainnya" supaya warna tidak berulang. Tanggal tanpa laporan tetap
// tampil sebagai nol.
function categoryTrend(buckets: Bucket[], points: CategoryTrendPoint[]) {
  const bucketOf = new Map(buckets.flatMap((bucket, i) => bucket.dates.map((date) => [date, i] as const)));
  const inRange = points.filter((point) => bucketOf.has(point.date));
  const nameOf = (point: CategoryTrendPoint) => point.name ?? "Tidak diketahui";

  const totals = new Map<string, number>();
  for (const point of inRange) totals.set(nameOf(point), (totals.get(nameOf(point)) ?? 0) + point.total);
  const top = [...totals].sort((a, b) => b[1] - a[1]).slice(0, CATEGORY_COLORS).map(([name]) => name);

  const series: Series[] = top.map((label, i) => ({ key: `c${i}`, label, color: `var(--exec-series-${i + 1})` }));
  if (totals.size > top.length) series.push({ key: "other", label: "Lainnya", color: "var(--exec-submitted)" });

  const rows: Row[] = buckets.map(({ date, range }) => ({
    date,
    range,
    ...Object.fromEntries(series.map(({ key }) => [key, 0])),
  }));
  for (const point of inRange) {
    const index = top.indexOf(nameOf(point));
    const key = index < 0 ? "other" : `c${index}`;
    const row = rows[bucketOf.get(point.date)!];
    row[key] = Number(row[key]) + point.total;
  }

  return { rows, series };
}

export function ReceivedPanel({ daily, extra }: { daily: DailyReceived[]; extra?: React.ReactNode }) {
  const range = useRange();
  const window = daily.slice(-range.days);
  const received = new Map(window.map((point) => [point.date, point.received]));
  const rows: Row[] = bucketize(window, range.activeGroup).map(({ date, range: span, dates }) => ({
    date,
    range: span,
    received: dates.reduce((sum, day) => sum + (received.get(day) ?? 0), 0),
  }));

  return (
    <DailyPanel
      title={`Laporan masuk ${range.days} hari terakhir`}
      action={<RangeControls name="laporan masuk" range={range} extra={extra} />}
      type="line"
      rows={rows}
      series={[{ key: "received", label: "Laporan masuk", color: "var(--exec-series-1)" }]}
      empty="Belum ada laporan masuk pada rentang ini."
    />
  );
}

export function CategoryTrendPanel({
  daily,
  points,
  extra,
}: {
  daily: DailyReceived[];
  points: CategoryTrendPoint[];
  extra?: React.ReactNode;
}) {
  const range = useRange();
  const { rows, series } = categoryTrend(bucketize(daily.slice(-range.days), range.activeGroup), points);

  return (
    <DailyPanel
      title={`Tren kategori ${range.days} hari terakhir`}
      action={<RangeControls name="tren kategori" range={range} extra={extra} />}
      type="stacked"
      rows={rows}
      series={series}
      empty="Belum ada laporan masuk pada rentang ini."
    />
  );
}
