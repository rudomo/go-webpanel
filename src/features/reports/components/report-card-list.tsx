"use client";

import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Calendar, ChevronRight, Eye, MapPin } from "lucide-react";
import { ReportListItem } from "../types";
import { formatDate } from "@/lib/format";
import { StatusPill, slaStage } from "./report-columns";

// Tampilan daftar versi kartu — dipakai di layar kecil (di bawah md) karena
// di sana tabel terlalu padat untuk dipakai tanpa scroll horisontal.
export function ReportCardList({
  reports,
  onOpenDrawer,
  basePath,
}: {
  reports: ReportListItem[];
  onOpenDrawer: (report: ReportListItem) => void;
  basePath: string;
}) {
  const router = useRouter();
  const openDetail = (code: string) => router.push(`${basePath}/${encodeURIComponent(code)}`);

  return (
    <ul className="space-y-3 md:hidden" aria-label="Daftar laporan">
      {reports.map((report) => {
        const stage = slaStage(report);
        const receivedAt = report.sla?.received_at;
        return (
          <li key={report.code}>
            <div
              role="link"
              tabIndex={0}
              onClick={() => openDetail(report.code)}
              onKeyDown={(event) => {
                if (event.key === "Enter" || event.key === " ") {
                  event.preventDefault();
                  openDetail(report.code);
                }
              }}
              className="cursor-pointer rounded-2xl border bg-card p-4 shadow-xs transition-colors hover:bg-muted/60"
            >
              {/* Kode status + tombol ringkasan */}
              <div className="flex items-center gap-2">
                <span className="min-w-0 font-mono text-xs font-bold text-primary">
                  {report.code}
                </span>
                <StatusPill status={report.status} />
                <Button
                  variant="ghost"
                  size="icon"
                  className="ml-auto size-11 rounded-xl text-muted-foreground hover:bg-muted/60 hover:text-foreground"
                  aria-label={`Lihat ringkasan ${report.code}`}
                  onClick={(event) => {
                    event.stopPropagation();
                    onOpenDrawer(report);
                  }}
                >
                  <Eye className="size-4" aria-hidden="true" />
                </Button>
              </div>

              {/* Judul */}
              <p className="mt-2 line-clamp-2 text-sm font-semibold leading-snug text-foreground">
                {report.title}
              </p>

              {/* Kategori + lokasi */}
              <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
                {report.category?.name && (
                  <span className="inline-flex items-center rounded-md bg-primary/10 px-2 py-0.5 font-medium text-primary">
                    {report.category.name}
                  </span>
                )}
                {report.location?.address && (
                  <span className="inline-flex min-w-0 items-center gap-1">
                    <MapPin className="size-3 shrink-0 text-muted-foreground/70" aria-hidden="true" />
                    <span className="truncate">{report.location.address}</span>
                  </span>
                )}
              </div>

              {/* Tenggat + tanggal terima */}
              <div className="mt-3 flex items-center justify-between gap-2 border-t pt-3 text-xs">
                <div className="min-w-0 leading-tight">
                  {stage.due ? (
                    <>
                      <p className="text-muted-foreground">{stage.label}</p>
                      <p
                        className={
                          stage.overdue
                            ? "font-bold text-destructive"
                            : "font-semibold text-foreground"
                        }
                      >
                        {formatDate(stage.due)}
                        {stage.overdue && " · telat"}
                      </p>
                    </>
                  ) : (
                    <p className="text-muted-foreground">—</p>
                  )}
                </div>
                <div className="flex shrink-0 items-center gap-3 text-muted-foreground">
                  {receivedAt && (
                    <span className="hidden min-[400px]:inline-flex items-center gap-1 whitespace-nowrap">
                      <Calendar className="size-3" aria-hidden="true" />
                      {formatDate(receivedAt)}
                    </span>
                  )}
                  <ChevronRight className="size-4" aria-hidden="true" />
                </div>
              </div>
            </div>
          </li>
        );
      })}
    </ul>
  );
}