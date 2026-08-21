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

type ReportTableProps = {
  reports: ReportListItem[];
};

export function ReportTable({ reports }: ReportTableProps) {
  const now = new Date();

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
            const dueAt = report.sla?.due_at;
            const receivedAt = report.sla?.received_at;
            const isOverdue =
              dueAt &&
              new Date(dueAt) < now &&
              report.status !== "resolved" &&
              report.status !== "rejected" &&
              report.status !== "closed";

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
                          {new Date(receivedAt).toLocaleDateString("id-ID", { dateStyle: "medium" })}
                        </span>
                      )}
                    </div>
                  </div>
                </TableCell>
                <TableCell className="hidden md:table-cell text-sm text-muted-foreground">
                  <div className="flex items-center gap-1.5">
                    <MapPin className="size-3.5 shrink-0 text-muted-foreground/70" />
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
                        : "secondary"
                    }
                    className="font-medium"
                  >
                    {statusLabel}
                  </Badge>
                </TableCell>
                <TableCell>
                  {dueAt ? (
                    <div className="flex items-center gap-1.5 text-xs">
                      <Calendar className="size-3.5 text-muted-foreground" />
                      <span className={isOverdue ? "text-destructive font-semibold" : "text-muted-foreground"}>
                        {new Date(dueAt).toLocaleDateString("id-ID", { dateStyle: "medium" })}
                      </span>
                      {isOverdue && (
                        <span title="Lewat Batas Waktu" className="inline-flex items-center">
                          <AlertCircle className="size-4 text-destructive shrink-0 animate-pulse" />
                        </span>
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
