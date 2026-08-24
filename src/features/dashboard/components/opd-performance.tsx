import { AlertTriangle } from "lucide-react";
import type { OpdPerformanceItem } from "../types";

// Warna batang memakai token tema; ambang mengikuti mockup.
function barClass(score: number): string {
  if (score < 70) return "bg-destructive";
  if (score < 85) return "bg-chart-4";
  return "bg-primary";
}

function scoreTextClass(score: number): string {
  return score < 70 ? "text-destructive font-bold" : "font-bold";
}

export function OpdPerformance({ items }: { items: OpdPerformanceItem[] }) {
  return (
    <section
      aria-label="Kinerja per OPD"
      className="rounded-2xl border bg-card p-4 shadow-xs"
    >
      <h2 className="text-sm font-extrabold">Kinerja OPD</h2>
      <p className="mt-0.5 text-xs text-muted-foreground">
        Persentase laporan selesai sesuai batas waktu
      </p>

      {items.length === 0 ? (
        <p className="py-8 text-center text-sm text-muted-foreground">
          Belum ada laporan yang didisposisi ke OPD pada periode ini.
        </p>
      ) : (
        <ul className="mt-4 space-y-3">
          {items.map((opd, i) => (
            <li key={opd.name}>
              <div className="flex items-baseline justify-between gap-2">
                <span className="flex min-w-0 items-baseline gap-1.5 text-xs font-semibold">
                  <span className="w-4 shrink-0 text-right text-muted-foreground">
                    {i + 1}.
                  </span>
                  <span className="truncate" title={opd.name}>
                    {opd.name}
                  </span>
                  {opd.score < 70 && (
                    <AlertTriangle
                      className="size-3 shrink-0 text-destructive"
                      strokeWidth={2.5}
                      aria-label="Kinerja di bawah 70%"
                    />
                  )}
                </span>
                <span className={`shrink-0 text-xs ${scoreTextClass(opd.score)}`}>
                  {opd.score}%
                </span>
              </div>
              <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-muted">
                <div
                  className={`h-full rounded-full ${barClass(opd.score)}`}
                  style={{ width: `${Math.max(opd.score, opd.score === 0 ? 0 : 2)}%` }}
                />
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
