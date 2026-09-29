"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useState } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Search, X } from "lucide-react";
import { STATUS_LABEL } from "../types";
import type { ReportCategory } from "../types";

type ReportFiltersProps = {
  categories: ReportCategory[];
  /** Basis rute tempat filter dipakai — /reports atau /verification. */
  basePath?: string;
  /** Antrean verifikasi semua berstatus awaiting_verification, jadi
      filter status tidak relevan di sana. */
  showStatus?: boolean;
};

export function ReportFilters({
  categories,
  basePath = "/reports",
  showStatus = true,
}: ReportFiltersProps) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [search, setSearch] = useState(searchParams.get("search") ?? "");
  const status = searchParams.get("status") ?? "all";
  const category = searchParams.get("category") ?? "all";

  const createQueryString = useCallback(
    (name: string, value: string) => {
      const params = new URLSearchParams(searchParams.toString());
      if (value && value !== "all") {
        params.set(name, value);
      } else {
        params.delete(name);
      }
      params.delete("page"); // reset ke halaman 1 saat filter berubah
      return params.toString();
    },
    [searchParams],
  );

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const query = createQueryString("search", search);
    router.push(`${basePath}?${query}`);
  };

  const handleStatusChange = (value: string) => {
    const query = createQueryString("status", value);
    router.push(`${basePath}?${query}`);
  };

  const handleCategoryChange = (value: string) => {
    const query = createQueryString("category", value);
    router.push(`${basePath}?${query}`);
  };

  const handleReset = () => {
    setSearch("");
    router.push(basePath);
  };

  const hasFilters =
    Boolean(search) ||
    (searchParams.get("status") && searchParams.get("status") !== "all") ||
    (searchParams.get("category") && searchParams.get("category") !== "all");

  return (
    <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between mb-6">
      <form onSubmit={handleSearchSubmit} className="flex gap-2 flex-1 max-w-md">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
          <Input
            placeholder="Cari kode (LB-...) atau judul..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9 h-10 rounded-xl"
          />
        </div>
        <Button type="submit" variant="secondary" className="h-11 rounded-xl px-4">
          Cari
        </Button>
      </form>

      <div className="flex items-center gap-2">
        {showStatus && (
          <Select value={status} onValueChange={handleStatusChange}>
            <SelectTrigger className="h-11 w-[180px] rounded-xl" aria-label="Filter status">
              <SelectValue placeholder="Semua Status" />
            </SelectTrigger>
            <SelectContent className="rounded-xl">
              <SelectItem value="all">Semua Status</SelectItem>
              {Object.entries(STATUS_LABEL).map(([key, label]) => (
                <SelectItem key={key} value={key}>
                  {label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}

        {categories.length > 0 && (
          <Select value={category} onValueChange={handleCategoryChange}>
            <SelectTrigger className="h-11 w-[180px] rounded-xl" aria-label="Filter kategori">
              <SelectValue placeholder="Semua Kategori" />
            </SelectTrigger>
            <SelectContent className="rounded-xl">
              <SelectItem value="all">Semua Kategori</SelectItem>
              {/* Nilai terpilih tetap tampil walau tak ada di halaman pertama */}
              {categories.some((c) => c.code === category) || category === "all" ? null : (
                <SelectItem value={category}>{category}</SelectItem>
              )}
              {categories.map((item) => (
                <SelectItem key={item.code} value={item.code}>
                  {item.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}

        {hasFilters && (
          <Button
            variant="ghost"
            size="sm"
            onClick={handleReset}
            className="h-11 px-3 text-muted-foreground hover:text-foreground"
            title="Reset Filter"
          >
            <X className="size-4 mr-1" />
            Reset
          </Button>
        )}
      </div>
    </div>
  );
}
