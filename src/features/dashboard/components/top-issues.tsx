import { TrendingUp } from "lucide-react";
import type { CategoryIssue } from "../types";

export function TopIssues({ issues }: { issues: CategoryIssue[] }) {
  const max = Math.max(...issues.map((i) => i.count), 1);

  return (
    <section
      aria-label="Isu terbanyak"
      className="flex min-h-0 flex-col rounded-2xl border bg-card p-4 shadow-xs xl:h-full"
    >
      <h2 className="flex items-center gap-1.5 text-sm font-extrabold">
        <TrendingUp className="size-4 text-primary" aria-hidden="true" />
        Isu Terbanyak
      </h2>
      <p className="mt-0.5 text-xs text-muted-foreground">
        Masukan untuk Musrenbang &amp; APBD
      </p>

      {/* Isi menggulir bila tinggi kotak dibatasi grid di samping peta. */}
      <div className="mt-4 min-h-0 flex-1 overflow-y-auto">
        {issues.length === 0 ? (
          <p className="py-8 text-center text-sm text-muted-foreground">
            Belum ada data kategori pada periode ini.
          </p>
        ) : (
          <ul className="space-y-3 pr-1">
            {issues.map((issue) => (
              <li key={issue.name}>
                <div className="flex items-baseline justify-between gap-2">
                  <span className="truncate text-xs font-semibold">{issue.name}</span>
                  <span className="shrink-0 text-xs font-bold">
                    {issue.count.toLocaleString("id-ID")}
                  </span>
                </div>
                <div className="mt-1 h-2 overflow-hidden rounded-full bg-muted">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-primary to-chart-1"
                    style={{ width: `${(issue.count / max) * 100}%` }}
                  />
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
