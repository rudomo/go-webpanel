"use client";

import { useState } from "react";
import { Maximize2, Minimize2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { CategoryTrendPoint, DailyReceived } from "../types";
import { CategoryTrendPanel, ReceivedPanel } from "./trend-panels";

type Card = "received" | "category";

// Kartu yang dilebarkan memakai satu baris penuh dan pindah ke paling atas;
// kartu lain mengisi tempat kosong secara berurutan. Hanya satu yang bisa lebar.
// Di bawah `xl` semua kartu sudah selebar layar, jadi tombolnya disembunyikan.
export function OverviewGrid({
  daily,
  points,
  children,
}: {
  daily: DailyReceived[];
  points: CategoryTrendPoint[];
  children: React.ReactNode;
}) {
  const [expanded, setExpanded] = useState<Card | null>(null);

  // Kartu tren yang tidak dilebarkan bersebelahan dengan kartu yang lebih
  // tinggi; `self-start` menjaga ukurannya tidak ikut meregang.
  const cellClass = (card: Card) =>
    cn("grid min-w-0", expanded === card ? "xl:order-first xl:col-span-2" : expanded && "xl:self-start");

  const toggle = (card: Card, name: string) => {
    const isExpanded = expanded === card;
    const Icon = isExpanded ? Minimize2 : Maximize2;
    return (
      <Button
        variant="outline"
        size="icon"
        className="hidden size-9 shrink-0 xl:inline-flex"
        aria-label={`${isExpanded ? "Perkecil" : "Perlebar"} kartu ${name}`}
        onClick={() => setExpanded(isExpanded ? null : card)}
      >
        <Icon />
      </Button>
    );
  };

  return (
    <div className="grid gap-4 xl:grid-cols-2">
      <div className={cellClass("received")}>
        <ReceivedPanel daily={daily} extra={toggle("received", "laporan masuk")} />
      </div>
      <div className={cellClass("category")}>
        <CategoryTrendPanel daily={daily} points={points} extra={toggle("category", "tren kategori")} />
      </div>
      {children}
    </div>
  );
}
