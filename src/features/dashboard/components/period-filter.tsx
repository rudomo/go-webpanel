"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { currentPeriod, periodOptions } from "../period";

export function PeriodFilter() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const value = searchParams.get("periode");

  const handleChange = (next: string) => {
    const params = new URLSearchParams(searchParams.toString());
    // Periode berjalan tidak perlu mengotori URL — itu bawaan halaman.
    if (next === currentPeriod()) {
      params.delete("periode");
    } else {
      params.set("periode", next);
    }
    router.push(`/dashboard?${params.toString()}`);
  };

  return (
    <div className="flex items-center gap-2">
      <Label htmlFor="dashboard-period" className="text-xs text-muted-foreground">
        Periode
      </Label>
      <Select
        value={value || currentPeriod()}
        onValueChange={handleChange}
      >
        <SelectTrigger id="dashboard-period" className="h-11 w-[200px] rounded-xl">
          <SelectValue />
        </SelectTrigger>
        <SelectContent className="rounded-xl">
          {periodOptions().map((option) => (
            <SelectItem key={option.value} value={option.value}>
              {option.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}
