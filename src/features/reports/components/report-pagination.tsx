"use client";

import { useSearchParams } from "next/navigation";
import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";

type ReportPaginationProps = {
  currentPage: number;
  totalPages: number;
  total: number;
  // Halaman lain (mis. /verification) memakai paginasi yang sama.
  basePath?: string;
};

// Jendela nomor halaman: selalu tampilkan 1 dan terakhir, sisipkan
// ellipsis bila celahnya lebar.
function getPageItems(current: number, total: number): (number | "ellipsis")[] {
  if (total <= 7) {
    return Array.from({ length: total }, (_, i) => i + 1);
  }
  const items: (number | "ellipsis")[] = [1];
  if (current > 3) items.push("ellipsis");
  for (
    let p = Math.max(2, current - 1);
    p <= Math.min(total - 1, current + 1);
    p++
  ) {
    items.push(p);
  }
  if (current < total - 2) items.push("ellipsis");
  items.push(total);
  return items;
}

export function ReportPagination({
  currentPage,
  totalPages,
  total,
  basePath = "/reports",
}: ReportPaginationProps) {
  const searchParams = useSearchParams();

  const pageHref = (page: number) => {
    const params = new URLSearchParams(searchParams.toString());
    params.set("page", String(page));
    return `${basePath}?${params.toString()}`;
  };

  if (total === 0) return null;

  return (
    <div className="flex flex-col gap-4 mt-6">
      <p className="text-sm text-muted-foreground text-center sm:text-left">
        Menampilkan halaman{" "}
        <span className="font-medium text-foreground">{currentPage}</span> dari{" "}
        <span className="font-medium text-foreground">{totalPages}</span> (Total{" "}
        <span className="font-medium text-foreground">{total}</span> laporan)
      </p>

      <Pagination className="sm:justify-end">
        <PaginationContent>
          <PaginationItem>
            <PaginationPrevious
              href={currentPage > 1 ? pageHref(currentPage - 1) : undefined}
              className={
                currentPage <= 1 ? "pointer-events-none opacity-50" : undefined
              }
            />
          </PaginationItem>

          {getPageItems(currentPage, totalPages).map((item, index) =>
            item === "ellipsis" ? (
              <PaginationItem key={`ellipsis-${index}`}>
                <PaginationEllipsis />
              </PaginationItem>
            ) : (
              <PaginationItem key={item}>
                <PaginationLink
                  href={pageHref(item)}
                  isActive={item === currentPage}
                  aria-label={`Halaman ${item}`}
                >
                  {item}
                </PaginationLink>
              </PaginationItem>
            )
          )}

          <PaginationItem>
            <PaginationNext
              href={
                currentPage < totalPages ? pageHref(currentPage + 1) : undefined
              }
              className={
                currentPage >= totalPages
                  ? "pointer-events-none opacity-50"
                  : undefined
              }
            />
          </PaginationItem>
        </PaginationContent>
      </Pagination>
    </div>
  );
}