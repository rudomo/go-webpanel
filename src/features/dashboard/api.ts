import { fetchReports } from "@/features/reports/api";
import type { ReportListItem } from "@/features/reports/types";
import type {
  AttentionItem,
  CategoryIssue,
  DailyTrendPoint,
  DashboardMapPoint,
  DashboardSummary,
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

export function buildOpdName(reports: ReportListItem[]): string | null {
  return reports.find((r) => r.opd_name !== null)?.opd_name ?? null;
}

function dateKey(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(
    date.getDate(),
  ).padStart(2, "0")}`;
}

// Rentang hari grafik: seluruh hari bulan terpilih, atau 30 hari
// terakhir bila periode "Semua" agar sumbu waktu tetap terbaca.
function buildDayRange(period: string): string[] {
  const keys: string[] = [];

  if (period === "all") {
    const end = new Date();
    for (let i = 29; i >= 0; i--) {
      const day = new Date(end);
      day.setDate(end.getDate() - i);
      keys.push(dateKey(day));
    }
    return keys;
  }

  const [year, month] = period.split("-").map(Number);
  const daysInMonth = new Date(year, month, 0).getDate();
  for (let day = 1; day <= daysInMonth; day++) {
    keys.push(`${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`);
  }
  return keys;
}

export function buildDailyTrend(
  periodReports: ReportListItem[],
  period: string,
): DailyTrendPoint[] {
  const range = buildDayRange(period);
  const byDay = new Map<string, DailyTrendPoint>(
    range.map((key) => [key, { date: key, incoming: 0, completed: 0, overdue: 0 }]),
  );

  for (const report of periodReports) {
    const receivedAt = report.sla?.received_at;
    // Laporan tanpa tanggal masuk tidak bisa diletakkan pada sumbu waktu.
    const receivedKey = receivedAt ? dateKey(new Date(receivedAt)) : null;

    if (receivedKey && byDay.has(receivedKey)) {
      byDay.get(receivedKey)!.incoming += 1;
      if (isOverdue(report)) {
        byDay.get(receivedKey)!.overdue += 1;
      }
    }

    if (report.status === "resolved") {
      const doneAt = report.verified_at ?? report.sla?.resolution_submitted_at;
      const doneKey = doneAt ? dateKey(new Date(doneAt)) : null;
      if (doneKey && byDay.has(doneKey)) {
        byDay.get(doneKey)!.completed += 1;
      }
    }
  }

  return range.map((key) => byDay.get(key)!);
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
