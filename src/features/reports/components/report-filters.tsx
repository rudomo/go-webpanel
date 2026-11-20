"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { Input } from "@/components/ui/input";
import { Search } from "lucide-react";
import type { ReportCategory } from "../types";

type ReportFiltersProps = {
  categories: ReportCategory[];
  basePath?: string;
};

export function ReportFilters({
  basePath = "/reports",
}: ReportFiltersProps) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [search, setSearch] = useState(searchParams.get("search") ?? "");

  // Auto-search effect
  useEffect(() => {
    // Abaikan jika nilai di input sama dengan di URL
    if (search === (searchParams.get("search") ?? "")) {
      return;
    }

    const handler = setTimeout(() => {
      // Hanya jalankan jika input kosong (reset) atau >= 3 karakter
      if (search.length === 0 || search.length >= 3) {
        const params = new URLSearchParams(searchParams.toString());
        if (search) {
          params.set("search", search);
        } else {
          params.delete("search");
        }
        params.delete("page"); // reset ke halaman 1
        router.push(`${basePath}?${params.toString()}`);
      }
    }, 500); // 500ms debounce

    return () => clearTimeout(handler);
  }, [search, searchParams, router, basePath]);

  return (
    <div className="flex items-center">
      <div className="relative flex-1 w-48">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
        <Input
          id="report-search"
          name="search"
          aria-label="Cari laporan"
          placeholder="Cari laporan..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="pl-9 h-9 rounded-lg bg-gray-50 border-gray-200"
        />
      </div>
    </div>
  );
}
