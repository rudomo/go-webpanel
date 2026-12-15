import Link from "next/link";
import { AlertTriangle, ArrowLeft } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { SummaryCards } from "@/features/dashboard/components/summary-cards";
import { TopIssues } from "@/features/dashboard/components/top-issues";
import type { DashboardSummary, CategoryIssue } from "@/features/dashboard/types";
import { ThemePreviewToggle } from "../theme-preview-tools";
import { lexend, sourceSans } from "../fonts";
import { DemoDashboardShell } from "./demo-sidebar";
import {
  DistrictDemoChart,
  TrendDemoChart,
  type DistrictRow,
  type TrendPoint,
} from "./demo-charts";
import "../theme.css";

export const metadata = {
  title: "Pratinjau Dashboard — Sage Warm",
  description: "Demo dashboard kabupaten dengan tema Sage Warm — data contoh.",
};

// Semua angka di bawah data contoh untuk melihat permukaan tema, bukan dari
// server. Label dan format mengikuti dashboard produksi supaya tampilannya
// memang seperti yang akan dilihat pengawas.
const MOCK_SUMMARY: DashboardSummary = {
  total: 1284,
  dispatched: 32,
  in_progress: 96,
  resolved: 1062,
  overdue: 17,
  average_rating: 4.3,
  total_change_pct: 12,
};

const MOCK_TREND: TrendPoint[] = [
  { date: "2026-09-08", incoming: 12, resolved: 9 },
  { date: "2026-09-09", incoming: 18, resolved: 11 },
  { date: "2026-09-10", incoming: 9, resolved: 14 },
  { date: "2026-09-11", incoming: 21, resolved: 16 },
  { date: "2026-09-12", incoming: 15, resolved: 12 },
  { date: "2026-09-13", incoming: 11, resolved: 8 },
  { date: "2026-09-14", incoming: 7, resolved: 6 },
  { date: "2026-09-15", incoming: 19, resolved: 13 },
  { date: "2026-09-16", incoming: 24, resolved: 17 },
  { date: "2026-09-17", incoming: 16, resolved: 15 },
  { date: "2026-09-18", incoming: 13, resolved: 10 },
  { date: "2026-09-19", incoming: 8, resolved: 9 },
  { date: "2026-09-20", incoming: 14, resolved: 11 },
  { date: "2026-09-21", incoming: 10, resolved: 12 },
];

const MOCK_DISTRICTS: DistrictRow[] = [
  { name: "Ponorogo", total: 214 },
  { name: "Babadan", total: 187 },
  { name: "Jenangan", total: 156 },
  { name: "Balong", total: 132 },
  { name: "Sukorejo", total: 118 },
  { name: "Mlarak", total: 94 },
  { name: "Ngebel", total: 71 },
  { name: "Sawoo", total: 58 },
];

const MOCK_ISSUES: CategoryIssue[] = [
  { category: "Perbaikan Jalan", count: 318 },
  { category: "Penerangan Jalan", count: 247 },
  { category: "Drainase", count: 186 },
  { category: "Air Bersih", count: 124 },
  { category: "Fasilitas Umum", count: 89 },
];

const MOCK_ATTENTION = [
  {
    code: "LB-2026-09-0118",
    title: "Lampu PJU mati total di Jl. Soekarno-Hatta sejak 12 September",
    overdue_days: 4,
  },
  {
    code: "LB-2026-09-0096",
    title: "Drainase tersumbat di depan Pasar Legi meluap saat hujan",
    overdue_days: 2,
  },
  {
    code: "LB-2026-08-0487",
    title: "Bangunan liar menutup trotoar Jl. Diponegoro",
    overdue_days: 1,
  },
];

function AttentionDemo() {
  return (
    <section
      aria-label="Laporan yang perlu perhatian"
      className="flex min-h-0 flex-col rounded-2xl border border-destructive/30 bg-card p-4 shadow-xs xl:h-full"
    >
      <h2 className="flex items-center gap-1.5 text-sm font-extrabold text-destructive">
        <AlertTriangle className="size-4" strokeWidth={2.5} aria-hidden="true" />
        Perlu Perhatian
      </h2>
      <p className="mt-0.5 text-xs text-muted-foreground">
        Laporan lewat batas waktu pada periode ini
      </p>

      {/* Isi menggulir bila tinggi kotak dibatasi grid di samping diagram. */}
      <div className="mt-3 min-h-0 flex-1 overflow-y-auto">
        <ul className="space-y-2 pr-1">
          {MOCK_ATTENTION.map((item) => (
            <li
              key={item.code}
              className={`flex items-start gap-2.5 rounded-lg p-2.5 ring-1 ${
                item.overdue_days >= 3
                  ? "bg-destructive/10 ring-destructive/20"
                  : "bg-chart-4/10 ring-border"
              }`}
            >
              <span
                className={`mt-1 size-2 shrink-0 rounded-full ${
                  item.overdue_days >= 3 ? "bg-destructive" : "bg-chart-4"
                }`}
                aria-hidden="true"
              />
              <div className="min-w-0 flex-1">
                <p className="line-clamp-2 text-xs font-semibold leading-snug">
                  {item.title}
                </p>
                <p className="mt-0.5 truncate text-[11px] text-muted-foreground">
                  {item.code} · Lewat batas waktu {item.overdue_days} hari
                </p>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

export default function ThemeDashboardDemoPage() {
  return (
    <div className={`theme-preview ${lexend.variable} ${sourceSans.variable}`}>
      <div className="min-h-screen bg-background text-foreground">
        <DemoDashboardShell>
          <div className="mx-auto max-w-7xl">
          {/* Header halaman demo */}
          <header className="mb-8 flex flex-wrap items-start justify-between gap-4">
            <div>
              <div className="flex items-center gap-3">
                <Badge variant="outline" className="mb-3 border-primary/30 bg-primary/5 text-primary">
                  DASHBOARD — data contoh
                </Badge>
              </div>
              <h1 className="text-3xl font-bold tracking-tight">
                Dashboard Kabupaten
              </h1>
              <p className="mt-1 max-w-2xl text-muted-foreground">
                Ringkasan laporan untuk pengawas: kartu angka, sebaran per
                kecamatan, isu terbanyak, dan laporan lewat batas waktu.
                Permukaan memakai token Sage Warm — warna hanya muncul pada
                status laporan dan data.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Link
                href="/theme-preview"
                className="inline-flex h-11 items-center gap-2 rounded-xl border bg-card px-4 text-sm font-semibold shadow-xs transition-colors hover:bg-accent"
              >
                <ArrowLeft className="size-4" aria-hidden="true" />
                Spec Sheet
              </Link>
              <ThemePreviewToggle />
            </div>
          </header>

          {/* Baris periode contoh */}
          <div className="mb-4 flex items-center justify-between gap-3">
            <p className="text-sm text-muted-foreground">
              Periode:{" "}
              <span className="font-semibold text-foreground">
                September 2026
              </span>
            </p>
          </div>

          <div className="space-y-4">
            <SummaryCards summary={MOCK_SUMMARY} />

            {/* Diagram sebaran menentukan tinggi baris; dua kotak kanan
                masing-masing setengahnya, isi yang melebihi kotak menggulir. */}
            <div className="grid grid-cols-1 gap-4 xl:grid-cols-5 xl:grid-rows-[repeat(2,minmax(0,1fr))]">
              <section
                aria-label="Sebaran laporan per kecamatan"
                className="rounded-2xl border bg-card p-4 shadow-xs xl:col-span-3 xl:row-span-2 xl:min-h-0"
              >
                <h2 className="text-sm font-extrabold">Sebaran per Kecamatan</h2>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  Banyaknya laporan masuk pada periode terpilih
                </p>
                <DistrictDemoChart rows={MOCK_DISTRICTS} />
              </section>
              <div className="xl:col-span-2 xl:min-h-0">
                <TopIssues issues={MOCK_ISSUES} />
              </div>
              <div className="xl:col-span-2 xl:min-h-0">
                <AttentionDemo />
              </div>
            </div>

            <section
              aria-label="Perkembangan harian laporan"
              className="rounded-2xl border bg-card p-4 shadow-xs"
            >
              <h2 className="text-sm font-extrabold">Perkembangan Harian</h2>
              <p className="mt-0.5 text-xs text-muted-foreground">
                Laporan masuk dan selesai — 8 September s.d. 21 September 2026
              </p>
              <TrendDemoChart items={MOCK_TREND} />
            </section>

            <footer className="border-t pt-6 text-center text-xs text-muted-foreground">
              Angka pada halaman ini contoh — sumber aslinya{" "}
              <code className="font-mono">GET /staff/aspirations/dashboard/summary</code>
              . Token tema dikelola di <code className="font-mono">src/app/globals.css</code>.
            </footer>
          </div>
          </div>
        </DemoDashboardShell>
      </div>
    </div>
  );
}