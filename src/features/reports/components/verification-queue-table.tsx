"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  AlertCircle,
  Calendar,
  Eye,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { VerificationQueueItem } from "../types";
import { ReportCardList } from "./report-card-list";
import { ReportDetailDrawer } from "./report-detail-drawer";

type VerificationQueueTableProps = {
  items: VerificationQueueItem[];
};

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

export function VerificationQueueTable({ items }: VerificationQueueTableProps) {
  const router = useRouter();
  const [activeItem, setActiveItem] = useState<VerificationQueueItem | null>(null);

  return (
    <>
      {/* Kartu di layar kecil; tabel hanya untuk md ke atas — sama dengan /reports. */}
      <ReportCardList reports={items} onOpenDrawer={setActiveItem} />

      <div className="hidden md:block rounded-2xl border bg-card shadow-xs overflow-hidden">
        <Table>
          <TableHeader className="bg-muted/50">
            <TableRow>
              <TableHead className="w-[140px] font-semibold">Kode</TableHead>
              <TableHead className="font-semibold">Laporan &amp; Kategori</TableHead>
              <TableHead className="hidden lg:table-cell w-[190px] font-semibold">
                Diserahkan
              </TableHead>
              <TableHead className="w-[200px] font-semibold">Batas Verifikasi</TableHead>
              <TableHead className="w-14 text-right">
                <span className="sr-only">Aksi</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {items.map((item) => {
              const due = item.sla?.verification_due_at;
              // Status telat ditetapkan server (sla.verification_overdue) —
              // panel tidak menghitung ulang sendiri.
              const overdue = Boolean(item.sla?.verification_overdue);

              return (
                <TableRow
                  key={item.code}
                  className="cursor-pointer hover:bg-muted/30 transition-colors"
                  onClick={() => router.push(`/verification/${encodeURIComponent(item.code)}`)}
                >
                  <TableCell className="font-mono font-medium">
                    <Link
                      href={`/verification/${encodeURIComponent(item.code)}`}
                      onClick={(event) => event.stopPropagation()}
                      className="text-primary hover:underline font-semibold"
                    >
                      {item.code}
                    </Link>
                  </TableCell>
                  <TableCell>
                    <div className="space-y-1">
                      <Link
                        href={`/verification/${encodeURIComponent(item.code)}`}
                        onClick={(event) => event.stopPropagation()}
                        className="font-semibold text-foreground hover:text-primary transition-colors line-clamp-1"
                      >
                        {item.title}
                      </Link>
                      {item.category?.name && (
                        <span className="inline-flex items-center rounded-md bg-primary/10 px-2 py-0.5 text-[11px] font-medium text-primary">
                          {item.category.name}
                        </span>
                      )}
                    </div>
                  </TableCell>
                  <TableCell className="hidden lg:table-cell text-xs text-muted-foreground">
                    {item.sla?.resolution_submitted_at ? (
                      <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
                        <Calendar className="size-3.5 shrink-0 text-muted-foreground/70" aria-hidden="true" />
                        {formatDate(item.sla.resolution_submitted_at)}
                      </span>
                    ) : (
                      <span className="text-muted-foreground/60">—</span>
                    )}
                  </TableCell>
                  <TableCell>
                    {/* Warna bukan satu-satunya penanda — telat selalu bertuliskan */}
                    <span
                      className={`inline-flex items-center gap-1.5 text-xs ${
                        overdue ? "text-destructive font-bold" : "text-muted-foreground"
                      }`}
                    >
                      {overdue && <AlertCircle className="size-3.5 shrink-0" aria-hidden="true" />}
                      {formatDate(due)}
                      {overdue && " · telat"}
                    </span>
                  </TableCell>
                  <TableCell className="text-right">
                    <Button
                      variant="ghost"
                      size="icon"
                      className="size-11 rounded-xl text-muted-foreground hover:bg-muted/60 hover:text-foreground"
                      aria-label={`Lihat ringkasan ${item.code}`}
                      onClick={(event) => {
                        event.stopPropagation();
                        setActiveItem(item);
                      }}
                    >
                      <Eye className="size-4" aria-hidden="true" />
                    </Button>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>

      <ReportDetailDrawer
        report={activeItem}
        open={activeItem !== null}
        onOpenChange={(open) => {
          if (!open) setActiveItem(null);
        }}
        basePath="/verification"
      />
    </>
  );
}