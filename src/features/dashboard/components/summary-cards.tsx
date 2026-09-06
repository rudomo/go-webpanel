import {
  CheckCircle2,
  Clock,
  FileText,
  Star,
  TrendingDown,
  TrendingUp,
} from "lucide-react";
import type { DashboardSummary } from "../types";

type CardProps = {
  icon: React.ComponentType<{ className?: string }>;
  value: string;
  label: string;
  sub?: React.ReactNode;
  tone?: "primary" | "destructive";
};

function SummaryCard({ icon: Icon, value, label, sub, tone = "primary" }: CardProps) {
  return (
    <div className="rounded-2xl border bg-card p-4 shadow-xs">
      <span
        className={`flex size-9 items-center justify-center rounded-lg ${
          tone === "destructive"
            ? "bg-destructive/10 text-destructive"
            : "bg-primary/10 text-primary"
        }`}
      >
        <Icon className="size-[17px]" aria-hidden="true" />
      </span>
      <p className="mt-3 text-2xl font-extrabold tracking-tight">{value}</p>
      <p className="text-xs font-semibold text-muted-foreground">{label}</p>
      {sub && (
        <p className="mt-0.5 flex items-center gap-1 text-xs text-muted-foreground/80">
          {sub}
        </p>
      )}
    </div>
  );
}

function formatRating(rating: number | null): string {
  if (rating === null) return "—";
  return rating.toLocaleString("id-ID", { minimumFractionDigits: 1 });
}

export function SummaryCards({ summary }: { summary: DashboardSummary }) {
  const resolvedPct =
    summary.total > 0
      ? Math.round((summary.resolved / summary.total) * 100)
      : 0;

  const change = summary.total_change_pct;
  const changeSub =
    change === null ? undefined : (
      <>
        {change >= 0 ? (
          <TrendingUp className="size-3.5 text-primary" aria-hidden="true" />
        ) : (
          <TrendingDown className="size-3.5 text-destructive" aria-hidden="true" />
        )}
        <span>
          {change >= 0 ? "+" : ""}
          {change}% dari periode sebelumnya
        </span>
      </>
    );

  return (
    <section aria-label="Ringkasan laporan" className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
      <SummaryCard
        icon={FileText}
        value={summary.total.toLocaleString("id-ID")}
        label="Laporan Masuk"
        sub={changeSub ?? "Periode terpilih"}
      />
      <SummaryCard
        icon={CheckCircle2}
        value={summary.resolved.toLocaleString("id-ID")}
        label="Selesai"
        // Yang sedang berjalan disebut di sini, bukan sebagai kartu kelima:
        // ia hanya berarti bila disandingkan dengan yang sudah selesai.
        sub={`${resolvedPct}% dari total · ${summary.in_progress.toLocaleString("id-ID")} ditangani`}
      />
      <SummaryCard
        icon={Clock}
        value={summary.overdue.toLocaleString("id-ID")}
        label="Lewat Batas Waktu"
        sub={summary.overdue > 0 ? "Perlu perhatian" : "Semua terpantau"}
        tone={summary.overdue > 0 ? "destructive" : "primary"}
      />
      <SummaryCard
        icon={Star}
        value={formatRating(summary.average_rating)}
        label="Rata-rata Kepuasan"
        sub="dari 5 bintang"
      />
    </section>
  );
}
