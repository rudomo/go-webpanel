"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { ChevronLeft, ChevronRight } from "lucide-react";

type ReportPaginationProps = {
  currentPage: number;
  totalPages: number;
  total: number;
  // Halaman lain (mis. /verification) memakai paginasi yang sama.
  basePath?: string;
};

export function ReportPagination({
  currentPage,
  totalPages,
  total,
  basePath = "/",
}: ReportPaginationProps) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const handlePageChange = (newPage: number) => {
    const params = new URLSearchParams(searchParams.toString());
    params.set("page", String(newPage));
    router.push(`${basePath}?${params.toString()}`);
  };

  if (total === 0) return null;

  return (
    <div className="flex flex-col sm:flex-row items-center justify-between gap-4 mt-6">
      <p className="text-sm text-muted-foreground">
        Menampilkan halaman <span className="font-medium text-foreground">{currentPage}</span> dari{" "}
        <span className="font-medium text-foreground">{totalPages}</span> (Total{" "}
        <span className="font-medium text-foreground">{total}</span> laporan)
      </p>

      <div className="flex items-center gap-2">
        <Button
          variant="outline"
          size="sm"
          onClick={() => handlePageChange(currentPage - 1)}
          disabled={currentPage <= 1}
          className="rounded-xl h-11 px-3"
        >
          <ChevronLeft className="size-4 mr-1" aria-hidden="true" />
          Sebelumnya
        </Button>
        <Button
          variant="outline"
          size="sm"
          onClick={() => handlePageChange(currentPage + 1)}
          disabled={currentPage >= totalPages}
          className="rounded-xl h-11 px-3"
        >
          Berikutnya
          <ChevronRight className="size-4 ml-1" aria-hidden="true" />
        </Button>
      </div>
    </div>
  );
}
