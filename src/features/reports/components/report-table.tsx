import Link from "next/link";
import { ReportListItem, STATUS_LABEL } from "../types";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Calendar, MapPin, AlertCircle } from "lucide-react";

type SlaStage = {
  label: string;
  due: string | null;
  overdue: boolean;
};

// Tenggat yang relevan berbeda menurut tahap laporan — ditetapkan server.
function slaStage(report: ReportListItem): SlaStage {
  const sla = report.sla;
  switch (report.status) {
    case "dispatched":
      return {
        label: "Batas respons",
        due: sla?.response_due_at ?? null,
        overdue: Boolean(sla?.response_overdue),
      };
    case "in_progress":
      return {
        label: "Batas selesai",
        due: sla?.due_at ?? null,
        overdue: Boolean(sla?.resolution_overdue),
      };
    case "awaiting_verification":
      return {
        label: "Batas verifikasi",
        due: sla?.verification_due_at ?? null,
        overdue: Boolean(sla?.verification_overdue),
      };
    default:
      return { label: "Diverifikasi", due: report.verified_at ?? null, overdue: false };
  }
}

function formatDate(value: string | null): string {
  if (!value) return "—";
  // Format eksplisit tanpa jam agar hasil stabil lintas timezone
  // (server UTC vs client WIB) — mencegah hydration mismatch.
  return new Date(value).toLocaleDateString("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

export function ReportTable({ reports }: { reports: ReportListItem[] }) {
  return (
    <div className="rounded-2xl border bg-card shadow-xs overflow-hidden">
      <Table>
        <TableHeader className="bg-muted/50">
          <TableRow>
            <TableHead className="w-[140px] font-semibold">Kode</TableHead>
            <TableHead className="font-semibold">Laporan & Kategori</TableHead>
            <TableHead className="hidden md:table-cell font-semibold">Lokasi</TableHead>
            <TableHead className="w-[160px] font-semibold">Status</TableHead>
            <TableHead className="w-[160px] font-semibold">Batas Waktu</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {reports.map((report) => {
            const stage = slaStage(report);
            const receivedAt = report.sla?.received_at;

            const statusLabel = STATUS_LABEL[report.status] ?? report.status;

            return (
              <TableRow key={report.code} className="hover:bg-muted/30 transition-colors">
                <TableCell className="font-mono font-medium">
                  <Link
                    href={`/reports/${report.code}`}
                    className="text-primary hover:underline font-semibold"
                  >
                    {report.code}
                  </Link>
                </TableCell>
                <TableCell>
                  <div className="space-y-1">
                    <Link
                      href={`/reports/${report.code}`}
                      className="font-semibold text-foreground hover:text-primary transition-colors line-clamp-1"
                    >
                      {report.title}
                    </Link>
                    <div className="flex items-center gap-2 text-xs text-muted-foreground flex-wrap">
                      {/* Badge kategori */}
                      {report.category?.name && (
                        <span className="inline-flex items-center rounded-md bg-primary/10 px-2 py-0.5 font-medium text-primary border border-primary/20">
                          {report.category.name}
                        </span>
                      )}
                      {/* Pemisah jika ada tanggal */}
                      {receivedAt && report.category?.name && (
                        <span className="text-border">•</span>
                      )}
                      {/* Tanggal masuk laporan */}
                      {receivedAt && (
                        <span>
                          {new Date(receivedAt).toLocaleDateString("id-ID", {
                            day: "numeric",
                            month: "long",
                            year: "numeric",
                          })}
                        </span>
                      )}
                    </div>
                  </div>
                </TableCell>
                <TableCell className="hidden md:table-cell text-sm text-muted-foreground">
                  <div className="flex items-center gap-1.5">
                    <MapPin className="size-3.5 shrink-0 text-muted-foreground/70" aria-hidden="true" />
                    <span className="truncate max-w-[200px]">
                      {report.location?.address ?? "Wilayah Kabupaten"}
                    </span>
                  </div>
                </TableCell>
                <TableCell>
                  <Badge
                    variant={
                      report.status === "resolved" || report.status === "closed"
                        ? "default"
                        : report.status === "rejected"
                        ? "destructive"
                        : report.status === "dispatched"
                        ? "outline"
                        : report.status === "in_progress"
                        ? "outline"
                        : report.status === "awaiting_verification"
                        ? "outline"
                        : "secondary"
                    }
                    className={`font-medium ${
                      report.status === "dispatched"
                        ? "border-red-300 bg-red-50 text-red-700 dark:border-red-700 dark:bg-red-950/50 dark:text-red-300"
                        : report.status === "in_progress"
                        ? "border-yellow-300 bg-yellow-50 text-yellow-700 dark:border-yellow-700 dark:bg-yellow-950/50 dark:text-yellow-300"
                        : report.status === "awaiting_verification"
                        ? "border-amber-700 bg-amber-100 text-amber-800 dark:border-amber-600 dark:bg-amber-950/60 dark:text-amber-300"
                        : ""
                    }`}
                  >
                    {statusLabel}
                  </Badge>
                </TableCell>
                <TableCell>
                  {stage.due ? (
                    <div className="flex items-center gap-1.5 text-xs">
                      <Calendar className="size-3.5 text-muted-foreground shrink-0" aria-hidden="true" />
                      <div className="leading-tight">
                        {/* Warna bukan satu-satunya penanda — tahap & telat tertulis */}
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
                      </div>
                      {stage.overdue && (
                        <AlertCircle
                          className="size-4 text-destructive shrink-0 animate-pulse"
                          aria-label="Lewat batas waktu"
                        />
                      )}
                    </div>
                  ) : (
                    <span className="text-xs text-muted-foreground">—</span>
                  )}
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </div>
  );
}
