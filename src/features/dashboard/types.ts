export type DashboardSummary = {
  total: number;
  resolved: number;
  overdue: number;
  average_rating: number | null;
  // Perubahan dibanding periode sebelumnya, persen. Null bila tak bisa dihitung.
  total_change_pct: number | null;
};

export type CategoryIssue = {
  name: string;
  count: number;
};

export type DailyTrendPoint = {
  date: string; // YYYY-MM-DD
  incoming: number;
  completed: number;
  overdue: number;
};

export type AttentionLevel = "high" | "medium";

export type AttentionItem = {
  code: string;
  title: string;
  opd_name: string | null;
  level: AttentionLevel;
};

export type DashboardMapPoint = {
  code: string;
  title: string;
  latitude: number;
  longitude: number;
  address: string | null;
};
