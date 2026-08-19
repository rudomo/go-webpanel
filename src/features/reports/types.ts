export type ReportStatus =
  | "submitted"
  | "dispatched"
  | "in_progress"
  | "awaiting_verification"
  | "resolved"
  | "rejected";

export const STATUS_LABEL: Record<string, string> = {
  submitted: "Terkirim",
  dispatched: "Diteruskan ke OPD",
  in_progress: "Sedang Ditangani",
  awaiting_verification: "Menunggu Pemeriksaan",
  resolved: "Selesai",
  rejected: "Belum Dapat Diproses",
};

export const STATUS_VARIANT: Record<string, string> = {
  submitted: "info",
  dispatched: "warning",
  in_progress: "warning",
  awaiting_verification: "info",
  resolved: "success",
  rejected: "destructive",
};

export type ReportCategory = {
  code: string;
  name: string;
  requires_evidence: boolean;
};

export type ReportListItem = {
  code: string;
  status: ReportStatus | string;
  title: string;
  opd_name: string | null;
  category: ReportCategory;
  due_at: string | null;
  created_at: string;
  village: string | null;
};

export type ReportPhoto = {
  url: string;
  caption: string | null;
  created_at: string;
};

export type ReportTimelineEntry = {
  status: ReportStatus | string;
  label: string;
  note: string | null;
  actor_name: string | null;
  created_at: string;
};

export type ReportDetail = {
  code: string;
  status: ReportStatus | string;
  title: string;
  content: string;
  category: ReportCategory;
  opd_name: string | null;
  reporter_name: string | null;
  reporter_phone: string | null;
  village: string | null;
  district: string | null;
  latitude: number | null;
  longitude: number | null;
  due_at: string | null;
  created_at: string;
  updated_at: string;
  photos: ReportPhoto[];
  timeline: ReportTimelineEntry[];
};

export type VerificationQueueItem = ReportListItem & {
  reporter_name: string | null;
};

export type PaginatedResponse<T> = {
  data: T[];
  total: number;
  page: number;
  per_page: number;
  total_pages: number;
};
