"use client";

import { Building2, IdCard } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { usePds } from "../store";

export function KpiCards() {
  const pds = usePds();
  const items = [
    { label: "Jumlah Perangkat Daerah", value: pds?.length, icon: Building2, tone: "bg-brand-dark/10 text-brand-dark dark:bg-brand-active/25 dark:text-brand-accent" },
    { label: "Jumlah Admin PD", value: pds?.reduce((sum, pd) => sum + pd.admins.length, 0), icon: IdCard, tone: "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-300" },
  ];

  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {items.map(({ label, value, icon: Icon, tone }) => (
        <Card key={label} className="flex-row items-center gap-4 p-5">
          <span className={`grid size-12 shrink-0 place-items-center rounded-xl ${tone}`}>
            <Icon className="size-5" />
          </span>
          <div>
            {value === undefined ? (
              <Skeleton className="h-8 w-12" />
            ) : (
              <div className="text-3xl font-bold leading-none">{value}</div>
            )}
            <div className="mt-1.5 text-sm text-muted-foreground">{label}</div>
          </div>
        </Card>
      ))}
    </div>
  );
}