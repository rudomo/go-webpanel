"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { createColumnHelper, useTable } from "@tanstack/react-table";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Eye } from "lucide-react";
import { columns } from "./report-columns";
import { features } from "./report-table-features";
import type { ReportTableFeatures } from "./report-table-features";
import { ReportCardList } from "./report-card-list";
import { ReportDetailDrawer } from "./report-detail-drawer";
import { ReportListItem } from "../types";

const columnHelper = createColumnHelper<ReportTableFeatures, ReportListItem>();

export function ReportTable({ reports }: { reports: ReportListItem[] }) {
  const router = useRouter();
  const [activeReport, setActiveReport] = useState<ReportListItem | null>(null);

  // Kolom aksi (icon lihat) — dibangun di komponen karena membutuhkan
  // handler pembuka drawer untuk baris yang diklik.
  const columnsWithActions = useMemo(
    () => [
      ...columns,
      columnHelper.display({
        id: "actions",
        header: () => <span className="sr-only">Aksi</span>,
        cell: ({ row }) => (
          <Button
            variant="ghost"
            size="icon"
            className="size-11 rounded-xl text-muted-foreground hover:bg-muted/60 hover:text-foreground"
            onClick={(event) => {
              // Row ini juga punya onClick navigasi — jangan navigasi,
              // cukup buka drawer.
              event.stopPropagation();
              setActiveReport(row.original);
            }}
            aria-label={`Lihat ringkasan ${row.original.code}`}
          >
            <Eye className="size-4" aria-hidden="true" />
          </Button>
        ),
      }),
    ],
    [],
  );

  const table = useTable({
    features,
    data: reports,
    columns: columnsWithActions,
  });

  return (
    <>
      {reports.length === 0 ? (
        <div className="grid gap-3 rounded-2xl border border-dashed bg-card p-8 text-center text-muted-foreground">
          <p>Tidak ada laporan.</p>
        </div>
      ) : (
        <>
          {/* Kartu di layar kecil; tabel hanya untuk md ke atas. */}
          <ReportCardList reports={reports} onOpenDrawer={setActiveReport} />

          <div className="hidden md:block rounded-2xl border bg-card shadow-xs overflow-hidden">
            <Table>
              <TableHeader className="bg-muted/50">
                {table.getHeaderGroups().map((headerGroup) => (
                  <TableRow key={headerGroup.id}>
                    {headerGroup.headers.map((header) => (
                      <TableHead
                        key={header.id}
                        className={
                          header.column.id === "code"
                            ? "hidden sm:table-cell pl-5"
                            : header.column.id === "location"
                              ? "hidden xl:table-cell w-[220px]"
                              : header.column.id === "deadline"
                                ? "hidden md:table-cell"
                                : header.column.id === "actions"
                                  ? "w-14 text-right"
                                  : undefined
                        }
                      >
                        <table.FlexRender header={header} />
                      </TableHead>
                    ))}
                  </TableRow>
                ))}
              </TableHeader>
              <TableBody>
                {table.getRowModel().rows.map((row) => (
                  <TableRow
                    key={row.id}
                    className="cursor-pointer hover:bg-muted/30 transition-colors"
                    onClick={() => router.push(`/reports/${row.original.code}`)}
                  >
                    {row.getAllCells().map((cell) => (
                      <TableCell
                        key={cell.id}
                        className={
                          cell.column.id === "code"
                            ? "hidden sm:table-cell py-3.5 pl-5 pr-3"
                            : cell.column.id === "title"
                              ? "py-3.5 pl-5 pr-3 sm:pl-0"
                              : cell.column.id === "location"
                                ? "hidden xl:table-cell py-3.5 pr-3 text-sm text-muted-foreground"
                                : cell.column.id === "deadline"
                                  ? "hidden md:table-cell py-3.5 pr-3"
                                  : cell.column.id === "actions"
                                    ? "py-3.5 pl-2 pr-4 text-right"
                                    : "py-3.5 pr-3"
                        }
                      >
                        <table.FlexRender cell={cell} />
                      </TableCell>
                    ))}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </>
      )}

      <ReportDetailDrawer
        report={activeReport}
        open={activeReport !== null}
        onOpenChange={(open) => {
          if (!open) setActiveReport(null);
        }}
      />
    </>
  );
}