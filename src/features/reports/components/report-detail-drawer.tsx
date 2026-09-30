"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { ArrowRight, Calendar, MapPin, RotateCw, X } from "lucide-react";
import { ReportDetail, ReportListItem } from "../types";
import { StatusPill } from "./report-columns";
import { ReportTimeline } from "./report-timeline";

type ReportDetailDrawerProps = {
  report: ReportListItem | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  basePath?: string;
};

function formatDate(value: string | null): string {
  if (!value) return "—";
  // Format eksplisit tanpa jam agar hasil stabil lintas timezone.
  return new Date(value).toLocaleDateString("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

// Isi drawer. Di-mount ulang (key={report.code}) setiap baris dibuka, jadi
// state awal "memuat" benar tanpa setState sinkron di dalam effect.
function DrawerBody({ report, basePath = '/reports' }: { report: ReportListItem; basePath?: string }) {
  const [detail, setDetail] = useState<ReportDetail | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;

    fetch(`/api/reports/${encodeURIComponent(report.code)}`)
      .then(async (res) => {
        const body = await res.json().catch(() => ({}));
        if (!res.ok) {
          throw new Error(body?.error ?? `Gagal memuat detail (${res.status})`);
        }
        return body.data as ReportDetail;
      })
      .then((data) => {
        if (!cancelled) setDetail(data);
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Gagal memuat detail laporan.");
        }
      });

    return () => {
      cancelled = true;
    };
  }, [report, attempt]);

  // Baris sudah memuat info singkat — bagian ini tidak perlu menunggu fetch.
  const receivedAt = report.sla?.received_at;

  return (
    <>
      <DrawerHeader className="text-left border-b pb-3">
        <div className="flex items-start gap-2">
          <div className="flex flex-1 flex-wrap items-center gap-2 pr-1">
            <span className="font-mono text-xs font-semibold text-primary">{report.code}</span>
            <StatusPill status={report.status} />
          </div>
          {/* Tombol tutup — penting di mobile karena gesture geser bisa
              terlewat; selalu tampak agar aksesibel. */}
          <DrawerClose asChild>
            <Button
              variant="ghost"
              size="icon"
              className="rounded-xl text-muted-foreground transition-colors hover:bg-muted/60 hover:text-foreground"
              aria-label="Tutup ringkasan"
            >
              <X className="size-4" aria-hidden="true" />
            </Button>
          </DrawerClose>
        </div>
        <DrawerTitle className="line-clamp-2 text-lg leading-snug">{report.title}</DrawerTitle>
        {report.category?.name && (
          <span className="inline-flex w-fit items-center rounded-md bg-primary/10 px-2 py-0.5 text-xs font-medium text-primary">
            {report.category.name}
          </span>
        )}
        <DrawerDescription className="sr-only">
          Ringkasan laporan {report.code}.
        </DrawerDescription>
      </DrawerHeader>

      <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4">
        <div className="grid grid-cols-1 gap-3 text-sm">
          <div className="flex items-start gap-2.5 text-muted-foreground">
            <MapPin className="size-4 shrink-0 mt-0.5 text-primary" aria-hidden="true" />
            <span>{report.location?.address ?? "Wilayah Kabupaten"}</span>
          </div>
          {receivedAt && (
            <div className="flex items-start gap-2.5 text-muted-foreground">
              <Calendar className="size-4 shrink-0 mt-0.5 text-primary" aria-hidden="true" />
              <span>Dilaporkan {formatDate(receivedAt)}</span>
            </div>
          )}
        </div>

        {/* Linimasa — diambil async saat drawer dibuka. */}
        <div>
          <h3 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground mb-3">
            Linimasa Penanganan
          </h3>
          {!error && !detail && (
            <div className="space-y-4">
              {[0, 1, 2].map((i) => (
                <div key={i} className="space-y-2">
                  <Skeleton className="h-4 w-40" />
                  <Skeleton className="h-12 w-full rounded-xl" />
                </div>
              ))}
            </div>
          )}
          {error && (
            <div className="grid gap-3 rounded-xl border border-destructive/30 bg-destructive/5 p-4">
              <p className="text-sm text-destructive">{error}</p>
              <Button
                variant="outline"
                size="sm"
                className="w-fit gap-2 rounded-xl"
                onClick={() => {
                  setAttempt((a) => a + 1);
                  setError(null);
                }}
              >
                <RotateCw className="size-3.5" aria-hidden="true" />
                Coba Lagi
              </Button>
            </div>
          )}
          {!error && detail && detail.timeline?.length > 0 && (
            <ReportTimeline timeline={detail.timeline} opdName={detail.opd_name} />
          )}
          {!error && detail && detail.timeline?.length === 0 && (
            <p className="text-sm text-muted-foreground">Belum ada riwayat penanganan.</p>
          )}
        </div>
      </div>

      <div className="border-t p-4">
        <Button asChild className="w-full gap-2 rounded-xl h-11">
          <Link href={`${basePath}/${report.code}`}>
            Lihat Detail Lengkap
            <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
        </Button>
      </div>
    </>
  );
}

export function ReportDetailDrawer({ report, open, onOpenChange, basePath }: ReportDetailDrawerProps) {
  return (
    <Drawer open={open} onOpenChange={onOpenChange} direction="right">
      <DrawerContent className="w-full sm:max-w-md h-screen">
        {report && <DrawerBody key={report.code} report={report} basePath={basePath} />}
      </DrawerContent>
    </Drawer>
  );
}
