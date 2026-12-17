import {
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Inbox,
  Loader,
  Star,
  TrendingDown,
  TrendingUp,
} from "lucide-react";
import type { DashboardSummary } from "../types";

// Tone per kartu memakai token tema (chart-*) supaya ikut mode terang/gelap —
// bukan warna keras satu-set. Kartu yang menonjol tetap primary; yang lain
// diberi warna pelengkap dari palet chart.
const TONES = {
  primary: {
    icon: "bg-primary/10 text-primary",
    glow: "from-primary/5",
    ring: "hover:border-primary/30",
  },
  chart2: {
    icon: "bg-chart-2/10 text-chart-2",
    glow: "from-chart-2/5",
    ring: "hover:border-chart-2/30",
  },
  chart3: {
    icon: "bg-chart-3/10 text-chart-3",
    glow: "from-chart-3/5",
    ring: "hover:border-chart-3/30",
  },
  chart4: {
    icon: "bg-chart-4/10 text-chart-4",
    glow: "from-chart-4/5",
    ring: "hover:border-chart-4/30",
  },
  destructive: {
    icon: "bg-destructive/10 text-destructive",
    glow: "from-destructive/5",
    ring: "hover:border-destructive/30",
  },
  chart5: {
    icon: "bg-chart-5/10 text-chart-5",
    glow: "from-chart-5/5",
    ring: "hover:border-chart-5/30",
  },
} as const;

type Tone = keyof typeof TONES;

type CardProps = {
  icon: React.ComponentType<{ className?: string }>;
  value: string;
  label: string;
  sub?: React.ReactNode;
  tone?: Tone;
};

function SummaryCard({ icon: Icon, value, label, sub, tone = "primary" }: CardProps) {
  const styles = TONES[tone];

  return (
    <div
      className={`group relative overflow-hidden rounded-2xl border bg-card p-5 shadow-xs transition-colors ${styles.ring}`}
    >
      {/* Pijar warna lembut di pojok — dekorasi, bukan penanda. */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-x-0 top-0 h-full bg-gradient-to-br ${styles.glow} to-transparent`}
      />
      <div className="relative">
        <span
          className={`flex size-10 items-center justify-center rounded-xl ${styles.icon}`}
        >
          <Icon className="size-5" aria-hidden="true" />
        </span>
        <p className="mt-3 text-2xl font-extrabold tracking-tight text-foreground">{value}</p>
        <p className="text-xs font-semibold text-muted-foreground">{label}</p>
        {sub && (
          <p className="mt-1 flex items-center gap-1 text-xs text-muted-foreground/80">
            {sub}
          </p>
        )}
      </div>
    </div>
  );
}

function formatRating(rating: number | null): string {
  if (rating === null) return "—";
  return rating.toLocaleString("id-ID", { minimumFractionDigits: 1 });
}

export function SummaryCards({
  summary,
  statusTruncated = false,
}: {
  summary: DashboardSummary;
  /** Pemindaian daftar status terpotong — angka kartu status tampil kurang. */
  statusTruncated?: boolean;
}) {
  const dispatched = summary.dispatched ?? 0;
  const inProgress = summary.in_progress ?? 0;
  const awaitingVerification = summary.awaiting_verification ?? 0;
  const truncatedNote = statusTruncated ? " · angka mungkin kurang" : "";

  // Penyebut persentase kartu Selesai adalah laporan yang BELUM selesai —
  // status resolved tidak ikut dihitung di `summary.total` versi tampilan ini.
  const unfinished = Math.max(summary.total - summary.resolved, 0);
  const resolvedPct =
    unfinished > 0 ? Math.round((summary.resolved / unfinished) * 100) : 0;
  const resolvedSub =
    summary.total === 0
      ? "Belum ada laporan"
      : unfinished === 0
        ? "Semua laporan selesai"
        : `${resolvedPct}% dari ${unfinished.toLocaleString("id-ID")} laporan belum selesai`;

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
    <section
      aria-label="Ringkasan laporan"
      className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 xl:grid-cols-3"
    >
      <SummaryCard
        icon={Inbox}
        value={dispatched.toLocaleString("id-ID")}
        label="Laporan Masuk"
        // "Masuk" = sudah diteruskan ke dinas ini, tapi belum mulai ditangani.
        sub={
          dispatched > 0
            ? `Belum ditangani${truncatedNote}`
            : "Semua sudah ditangani"
        }
        tone={dispatched > 0 ? "primary" : "chart2"}
      />
      <SummaryCard
        icon={Loader}
        value={inProgress.toLocaleString("id-ID")}
        label="Sedang Ditangani"
        sub={
          inProgress > 0
            ? `Sedang dikerjakan petugas${truncatedNote}`
            : "Tidak ada yang dikerjakan"
        }
        tone="chart3"
      />
      <SummaryCard
        icon={ClipboardCheck}
        value={awaitingVerification.toLocaleString("id-ID")}
        label="Menunggu Pemeriksaan"
        sub={
          awaitingVerification > 0
            ? `Menunggu verifikasi Kabid${truncatedNote}`
            : "Tidak ada yang menunggu"
        }
        tone="chart5"
      />
      <SummaryCard
        icon={CheckCircle2}
        value={summary.resolved.toLocaleString("id-ID")}
        label="Selesai"
        sub={resolvedSub}
        tone="chart2"
      />
      <SummaryCard
        icon={Clock}
        value={summary.overdue.toLocaleString("id-ID")}
        label="Lewat Batas Waktu"
        sub={summary.overdue > 0 ? "Perlu perhatian" : "Semua terpantau"}
        tone={summary.overdue > 0 ? "destructive" : "chart3"}
      />
      <SummaryCard
        icon={Star}
        value={formatRating(summary.average_rating)}
        label="Rata-rata Kepuasan"
        sub="dari 5 bintang"
        tone="chart4"
      />
    </section>
  );
}