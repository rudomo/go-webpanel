"use client";

import { useTransition } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";

// Judul + pemilih periode. Periode disimpan di alamat supaya tautan dan muat
// ulang membuka periode yang sama. Selama data baru diambil, isi lama diredupkan.
export function PeriodFrame({
  title,
  param,
  value,
  options,
  children,
}: {
  title: string;
  param: "month" | "year";
  value: string;
  options: { value: string; label: string }[];
  children: React.ReactNode;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const [pending, startTransition] = useTransition();

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold">{title}</h1>
        <div className="flex items-center gap-2">
          {pending && <Loader2 className="size-4 animate-spin text-muted-foreground" aria-label="Memuat data" />}
          <Select value={value} onValueChange={(next) => startTransition(() => router.push(`${pathname}?${param}=${next}`))}>
            <SelectTrigger aria-label={param === "month" ? "Pilih bulan" : "Pilih tahun"} className="min-h-11 bg-card md:min-h-9">
              <SelectValue />
            </SelectTrigger>
            <SelectContent position="popper" align="end">
              {options.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>
      <div aria-busy={pending} className={cn("space-y-4 transition-opacity", pending && "opacity-50")}>
        {children}
      </div>
    </div>
  );
}
