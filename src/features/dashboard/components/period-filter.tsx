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
import { periodOptions } from "../period";

export function PeriodFilter() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const value = searchParams.get("period");

  const handleChange = (next: string) => {
    const params = new URLSearchParams(searchParams.toString());
    // Semua Periode adalah bawaan halaman, jadi tidak perlu mengotori URL.
    if (next === "all") {
      params.delete("period");
    } else {
      params.set("period", next);
    }
    router.push(`/dashboard?${params.toString()}`);
  };

  return (
    <div className="flex items-center gap-2">
      <Label htmlFor="dashboard-period" className="text-xs text-muted-foreground">
        Periode
      </Label>
      <Select
        value={value || "all"}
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
