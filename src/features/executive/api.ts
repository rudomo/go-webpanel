// ⚠️ Khusus server: membawa token pegawai.
import { api } from "@/lib/api";
import type { MonthlyReport, Overview, YearlyReport } from "./types";

// Cakupan data ditentukan server dari role pemanggil. `days` hanya membatasi
// `daily` dan `category_trend`; 90 adalah batas server.
export async function fetchOverview(token: string, days = 90): Promise<Overview> {
  const res = await api.get<{ data?: Overview }>(`/dashboard/overview?days=${days}`, {
    token,
    cache: "no-store",
  });
  if (!res?.data?.summary) throw new Error("Respons server tidak berisi data ringkasan.");
  return res.data;
}

export async function fetchMonthly(token: string, month: string): Promise<MonthlyReport> {
  const res = await api.get<{ data?: MonthlyReport }>(`/dashboard/monthly?month=${encodeURIComponent(month)}`, {
    token,
    cache: "no-store",
  });
  if (!res?.data?.summary?.current) throw new Error("Respons server tidak berisi data laporan bulanan.");
  return res.data;
}

export async function fetchYearly(token: string, year: string): Promise<YearlyReport> {
  const res = await api.get<{ data?: YearlyReport }>(`/dashboard/yearly?year=${encodeURIComponent(year)}`, {
    token,
    cache: "no-store",
  });
  if (!res?.data?.summary?.current) throw new Error("Respons server tidak berisi data laporan tahunan.");
  return res.data;
}
