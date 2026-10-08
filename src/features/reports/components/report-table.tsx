"use client";

import { useMemo } from "react";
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
import { columns } from "./report-columns";
import { features } from "./report-table-features";
import type { ReportTableFeatures } from "./report-table-features";
import { ReportListItem } from "../types";

const columnHelper = createColumnHelper<ReportTableFeatures, ReportListItem>();

export function ReportTable({ reports, onReportSelect }: { reports: ReportListItem[], onReportSelect: (report: ReportListItem) => void }) {
  const table = useTable({
    features,
    data: reports,
    columns,
  });

  return (
    <div className="rounded-2xl border bg-card shadow-xs overflow-hidden">
      <Table>
        <TableHeader className="bg-muted/50">
          {table.getHeaderGroups().map((headerGroup) => (
            <TableRow key={headerGroup.id}>
              {headerGroup.headers.map((header) => (
                <TableHead
                  key={header.id}
                  className={
                    header.column.id === "number"
                      ? "pl-5 w-14 text-center"
                      : header.column.id === "title"
                        ? "pl-3"
                        : header.column.id === "location"
                          ? "hidden xl:table-cell w-[220px]"
                          : header.column.id === "deadline"
                            ? "hidden md:table-cell"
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
              onClick={() => onReportSelect(row.original)}
            >
              {row.getAllCells().map((cell) => (
                <TableCell
                  key={cell.id}
                  className={
                    cell.column.id === "number"
                      ? "py-3.5 pl-5 pr-3 text-sm text-muted-foreground text-center"
                      : cell.column.id === "title"
                        ? "py-3.5 pl-3 pr-3"
                        : cell.column.id === "location"
                          ? "hidden xl:table-cell py-3.5 pr-3 text-sm text-muted-foreground"
                          : cell.column.id === "deadline"
                            ? "hidden md:table-cell py-3.5 pr-3"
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
  );
}