import Link from "next/link";
import { AlertCircle } from "lucide-react";
import type { VerificationQueueItem } from "../types";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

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
  return (
    <div className="rounded-2xl border bg-card shadow-xs overflow-hidden">
      <Table>
        <TableHeader className="bg-muted/50">
          <TableRow>
            <TableHead className="w-[140px] font-semibold">Kode</TableHead>
            <TableHead className="font-semibold">Laporan &amp; Kategori</TableHead>
            <TableHead className="hidden md:table-cell w-[190px] font-semibold">
              Diserahkan
            </TableHead>
            <TableHead className="w-[200px] font-semibold">Batas Verifikasi</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {items.map((item) => {
            const due = item.sla?.verification_due_at;
            // Status telat ditetapkan server (sla.verification_overdue) —
            // panel tidak menghitung ulang sendiri.
            const overdue = Boolean(item.sla?.verification_overdue);

            return (
              <TableRow key={item.code} className="hover:bg-muted/30 transition-colors">
                <TableCell className="font-mono font-medium">
                  <Link
                    href={`/reports/${encodeURIComponent(item.code)}`}
                    className="text-primary hover:underline font-semibold"
                  >
                    {item.code}
                  </Link>
                </TableCell>
                <TableCell>
                  <div className="space-y-1">
                    <Link
                      href={`/reports/${encodeURIComponent(item.code)}`}
                      className="font-semibold text-foreground hover:text-primary transition-colors line-clamp-1"
                    >
                      {item.title}
                    </Link>
                    {item.category?.name && (
                      <p className="text-xs text-muted-foreground">{item.category.name}</p>
                    )}
                  </div>
                </TableCell>
                <TableCell className="hidden md:table-cell text-xs text-muted-foreground">
                  {formatDate(item.sla?.resolution_submitted_at ?? null)}
                </TableCell>
                <TableCell>
                  {/* Warna bukan satu-satunya penanda — telat selalu bertuliskan */}
                  <span
                    className={`inline-flex items-center gap-1.5 text-xs ${
                      overdue ? "text-destructive font-bold" : "text-muted-foreground"
                    }`}
                  >
                    {overdue && (
                      <AlertCircle className="size-3.5 shrink-0" aria-hidden="true" />
                    )}
                    {formatDate(due)}
                    {overdue && " · telat"}
                  </span>
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </div>
  );
}
