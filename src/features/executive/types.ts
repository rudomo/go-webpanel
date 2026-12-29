// Bentuk respons GET /dashboard/overview — lihat api-dashboard-eksekutif.md §4.
// `name` bisa null bila data induknya sudah tidak ada.

export type OpenStatus = "submitted" | "dispatched" | "in_progress" | "awaiting_verification";

export type StatusCounts = Partial<Record<OpenStatus, number>>;

export type DailyReceived = { date: string; received: number };

export type CategoryTrendPoint = {
  date: string;
  category_id: string | null;
  name: string | null;
  total: number;
};

export type Backlog = {
  name: string | null;
  unresolved: number;
  late: number;
  max_days_late: number | null;
  by_status: StatusCounts;
  late_by_age: { d1_7: number; d8_30: number; over_30: number };
};

export type OpdBacklog = Backlog & { opd_id: number | null };
export type CategoryBacklog = Backlog & { category_id: string | null };

export type Overview = {
  generated_at: string;
  days: number;
  summary: {
    unresolved: number;
    late: number;
    by_status: StatusCounts;
    late_by_age: { d1_7: number; d8_30: number; over_30: number };
  };
  daily: DailyReceived[];
  category_trend: CategoryTrendPoint[];
  unresolved_by_opd: OpdBacklog[];
  unresolved_by_category: CategoryBacklog[];
};

// GET /dashboard/monthly (§5). Rata-rata dan persentase tanpa data bernilai null.
export type PeriodStats = {
  received: number;
  rejected: number;
  resolved: number;
  resolution_rate: number | null;
  resolved_late: number;
  on_time_pct: number | null;
  late_response: number;
  avg_response_hours: number | null;
  avg_resolution_hours: number | null;
  avg_verification_hours: number | null;
  rating: number | null;
};

export type OpdStats = PeriodStats & { opd_id: number | null; name: string | null };

export type SlaStats = {
  resolved_on_time: number;
  resolved_late: number;
  open_within_sla: number;
  open_late: number;
};

export type MonthlyReport = {
  month: string;
  summary: { current: PeriodStats; previous: PeriodStats | null };
  daily: { date: string; received: number; resolved: number }[];
  sla: SlaStats | null;
  opd: OpdStats[];
  categories: { category_id: string | null; name: string | null; current: number; previous: number }[];
  villages: { village_id: number | null; name: string | null; total: number }[];
};

// GET /dashboard/yearly (§6). `totals` berisi 12 angka, indeks 0 = Januari.
export type YearlyReport = {
  year: number;
  summary: { current: PeriodStats; previous: PeriodStats | null };
  months: (PeriodStats & { month: string })[];
  category_by_month: { category_id: string | null; name: string | null; totals: number[] }[];
  opd: OpdStats[];
};
