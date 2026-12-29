"use client";

import { useState } from "react";
import { ArrowDown, ArrowUp, ArrowUpDown } from "lucide-react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { cn } from "@/lib/utils";
import { formatDecimal, formatPercent } from "../format";
import { unresolvedCount } from "../stats";
import type { OpdStats } from "../types";
import { ChartPanel } from "./charts";

type Key = "name" | "received" | "resolved" | "resolved_late" | "on_time_pct" | "rating" | "unresolved";

const COLUMNS: { key: Key; label: string; format?: (value: number | null) => string }[] = [
  { key: "name", label: "Perangkat Daerah" },
  { key: "received", label: "Masuk" },
  { key: "resolved", label: "Selesai" },
  { key: "resolved_late", label: "Selesai Terlambat" },
  { key: "on_time_pct", label: "Tepat waktu", format: formatPercent },
  { key: "rating", label: "Rating", format: formatDecimal },
  { key: "unresolved", label: "Belum selesai" },
];

const HIGHLIGHT = "bg-amber-100 dark:bg-amber-500/20";

export function OpdTable({ rows, title, empty }: { rows: OpdStats[]; title: string; empty: string }) {
  const [sort, setSort] = useState<{ key: Key; ascending: boolean }>({ key: "on_time_pct", ascending: false });

  // Baris tanpa data selalu di bawah, ke arah mana pun diurutkan.
  const sorted = rows.map((row) => ({ ...row, unresolved: unresolvedCount(row) })).sort((a, b) => {
    const left = a[sort.key];
    const right = b[sort.key];
    if (left == null || right == null) return Number(left == null) - Number(right == null);
    const order =
      typeof left === "string" ? left.localeCompare(String(right), "id") : Number(left) - Number(right);
    return sort.ascending ? order : -order;
  });

  return (
    <ChartPanel title={title} empty={rows.length === 0 && empty}>
      <Table>
        <TableHeader>
          <TableRow>
            {COLUMNS.map(({ key, label }) => {
              const active = sort.key === key;
              const Icon = !active ? ArrowUpDown : sort.ascending ? ArrowUp : ArrowDown;
              return (
                <TableHead
                  key={key}
                  className={key === "unresolved" ? HIGHLIGHT : undefined}
                  aria-sort={active ? (sort.ascending ? "ascending" : "descending") : "none"}
                >
                  <button
                    type="button"
                    className="flex min-h-11 items-center gap-1 font-medium md:min-h-9"
                    // Klik pertama: nama A–Z, angka dari terbesar.
                    onClick={() => setSort({ key, ascending: active ? !sort.ascending : key === "name" })}
                  >
                    {label}
                    <Icon aria-hidden className={active ? "size-3.5" : "size-3.5 opacity-40"} />
                  </button>
                </TableHead>
              );
            })}
          </TableRow>
        </TableHeader>
        <TableBody>
          {sorted.map((row, i) => (
            <TableRow key={row.opd_id ?? `none-${i}`}>
              {COLUMNS.map(({ key, format }) => (
                <TableCell
                  key={key}
                  className={cn(
                    key === "name" ? "whitespace-normal" : "tabular-nums",
                    key === "unresolved" && cn("font-semibold", HIGHLIGHT),
                  )}
                >
                  {key === "name" ? (row.name ?? "Tidak diketahui") : format ? format(row[key]) : (row[key] ?? "-")}
                </TableCell>
              ))}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </ChartPanel>
  );
}
