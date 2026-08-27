import Link from "next/link";
import { AlertTriangle } from "lucide-react";
import type { AttentionItem } from "../types";

export function AttentionList({ items }: { items: AttentionItem[] }) {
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

      {/* Isi menggulir bila tinggi kotak dibatasi grid di samping peta. */}
      <div className="mt-3 min-h-0 flex-1 overflow-y-auto">
        {items.length === 0 ? (
          <p className="py-8 text-center text-sm text-muted-foreground">
            Tidak ada laporan lewat batas waktu. Seluruhnya terpantau.
          </p>
        ) : (
          <ul className="space-y-2 pr-1">
            {items.map((item) => (
              <li
                key={item.code}
                className={`flex items-start gap-2.5 rounded-lg p-2.5 ring-1 ${
                  item.level === "high"
                    ? "bg-destructive/10 ring-destructive/20"
                    : "bg-chart-4/10 ring-border"
                }`}
              >
                {/* Titik warna saja tidak cukup — tingkat urgensi juga tertulis */}
                <span
                  className={`mt-1 size-2 shrink-0 rounded-full ${
                    item.level === "high" ? "bg-destructive" : "bg-chart-4"
                  }`}
                  aria-hidden="true"
                />
                <div className="min-w-0 flex-1">
                  <p className="line-clamp-2 text-xs font-semibold leading-snug">
                    {item.title}
                  </p>
                  <p className="mt-0.5 truncate text-[11px] text-muted-foreground">
                    {item.opd_name ?? "Belum didisposisi"} ·{" "}
                    {item.level === "high"
                      ? "belum ditangani, lewat batas respons"
                      : "lewat batas penyelesaian"}
                  </p>
                </div>
                <Link
                  href={`/reports/${encodeURIComponent(item.code)}`}
                  className="shrink-0 inline-flex items-center rounded-md bg-background px-3 py-2 min-h-11 text-xs font-bold ring-1 ring-border hover:bg-muted"
                >
                  Lihat
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
