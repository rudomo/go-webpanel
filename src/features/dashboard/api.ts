import { fetchReports } from "@/features/reports/api";
import type { ReportListItem } from "@/features/reports/types";
import type {
  AttentionItem,
  CategoryIssue,
  DashboardMapPoint,
  DashboardSummary,
  OpdPerformanceItem,
} from "./types";
import { isInPeriod, previousPeriod } from "./period";

// Batas pengambilan halaman — dashboard pantau, bukan ekspor data.
const MAX_PAGES = 30;
const PER_PAGE = 100;

function isActive(report: ReportListItem): boolean {
  return report.status !== "resolved" && report.status !== "rejected";
}

function isOverdue(report: ReportListItem): boolean {
  const sla = report.sla;
  if (!sla) return false;
  return (
    Boolean(sla.response_overdue) ||
    (isActive(report) && Boolean(sla.resolution_overdue)) ||
    (isActive(report) && Boolean(sla.verification_overdue))
  );
}

// Mengambil seluruh laporan yang terlihat oleh akun ini.
export async function fetchAllReports(token: string): Promise<ReportListItem[]> {
  const all: ReportListItem[] = [];
  let page = 1;
  let lastPage = 1;

  do {
    const res = await fetchReports(token, { page, per_page: PER_PAGE });
    all.push(...(res.data ?? []));
    lastPage = res.meta?.last_page ?? 1;
    page += 1;
  } while (page <= Math.min(lastPage, MAX_PAGES));

  return all;
}

export function filterByPeriod(
  reports: ReportListItem[],
  period: string,
): ReportListItem[] {
  return reports.filter((report) =>
    isInPeriod(report.sla?.received_at, period),
  );
}

function averageRating(reports: ReportListItem[]): number | null {
  const rated = reports.filter((r) => typeof r.rating === "number");
  if (rated.length === 0) return null;
  const sum = rated.reduce((acc, r) => acc + (r.rating ?? 0), 0);
  return Math.round((sum / rated.length) * 10) / 10;
}

function changePct(current: number, previous: number | null): number | null {
  if (previous === null || previous === 0) return null;
  return Math.round(((current - previous) / previous) * 100);
}

export function buildSummary(
  periodReports: ReportListItem[],
  allReports: ReportListItem[],
  period: string,
): DashboardSummary {
  const prev = previousPeriod(period);
  const prevTotal =
    prev !== null
      ? filterByPeriod(allReports, prev).length
      : null;

  return {
    total: periodReports.length,
    resolved: periodReports.filter((r) => r.status === "resolved").length,
    overdue: periodReports.filter(isOverdue).length,
    average_rating: averageRating(periodReports),
    total_change_pct: changePct(periodReports.length, prevTotal),
  };
}

export function buildOpdPerformance(
  periodReports: ReportListItem[],
): OpdPerformanceItem[] {
  const byOpd = new Map<string, { total: number; onTime: number }>();

  for (const report of periodReports) {
    // Laporan belum didisposisi tidak punya OPD — tidak dinilai.
    if (!report.opd_name) continue;
    const entry = byOpd.get(report.opd_name) ?? { total: 0, onTime: 0 };
    entry.total += 1;
    if (report.status === "resolved" && !report.sla?.resolution_overdue) {
      entry.onTime += 1;
    }
    byOpd.set(report.opd_name, entry);
  }

  return [...byOpd.entries()]
    .map(([name, { total, onTime }]) => ({
      name,
      total,
      completed_on_time: onTime,
      score: total > 0 ? Math.round((onTime / total) * 100) : 0,
    }))
    .sort((a, b) => b.score - a.score || b.total - a.total)
    .slice(0, 8);
}

export function buildTopIssues(
  periodReports: ReportListItem[],
): CategoryIssue[] {
  const byCategory = new Map<string, number>();
  for (const report of periodReports) {
    const name = report.category?.name;
    if (!name) continue;
    byCategory.set(name, (byCategory.get(name) ?? 0) + 1);
  }

  return [...byCategory.entries()]
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 6);
}

export function buildAttentionList(
  periodReports: ReportListItem[],
): AttentionItem[] {
  return periodReports
    .filter(isOverdue)
    .sort((a, b) => {
      // Yang belum tersentuh sama sekali lebih darurat.
      const aHigh = a.sla?.response_overdue ? 0 : 1;
      const bHigh = b.sla?.response_overdue ? 0 : 1;
      return aHigh - bHigh;
    })
    .slice(0, 5)
    .map((report) => ({
      code: report.code,
      title: report.title,
      opd_name: report.opd_name,
      level: report.sla?.response_overdue ? "high" : "medium",
    }));
}

export function buildMapPoints(
  periodReports: ReportListItem[],
): DashboardMapPoint[] {
  return periodReports.flatMap((report) => {
    const { latitude, longitude } = report.location ?? {};
    if (
      typeof latitude !== "number" ||
      typeof longitude !== "number" ||
      isNaN(latitude) ||
      isNaN(longitude)
    ) {
      return [];
    }
    return [
      {
        code: report.code,
        title: report.title,
        latitude,
        longitude,
        address: report.location?.address ?? null,
      },
    ];
  });
}
