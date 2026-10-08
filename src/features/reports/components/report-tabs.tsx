"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { cn } from "@/lib/utils";

export function ReportTabs({ basePath = "/reports" }: { basePath?: string }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  // Default ke 'dispatched' jika status belum diatur
  const currentStatus = searchParams.get("status") ?? "dispatched";

  const tabs = [
    { value: "dispatched", label: "Laporan Masuk" },
    { value: "in_progress", label: "Sedang Ditangani" },
    { value: "awaiting_verification", label: "Menunggu Pemeriksaan" },
    { value: "resolved", label: "Selesai" },
  ];

  const handleTabChange = (value: string) => {
    const params = new URLSearchParams(searchParams.toString());
    params.set("status", value);
    params.delete("page");
    router.push(`${basePath}?${params.toString()}`);
  };

  return (
    <div className="flex">
      {tabs.map((tab) => (
        <button
          key={tab.value}
          onClick={() => handleTabChange(tab.value)}
          className={cn(
            "px-4 py-3 text-sm font-medium transition-colors cursor-pointer",
            currentStatus === tab.value
              ? "font-bold text-brand-dark border-b-2 border-brand-dark"
              : "text-gray-500 hover:text-gray-700"
          )}
        >
          {tab.label}
        </button>
      ))}
    </div>
  );
}
