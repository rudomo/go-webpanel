export type ReportStatus =
  | "dispatched"
  | "in_progress"
  | "awaiting_verification"
  | "resolved"
  | "rejected";

export const STATUS_LABEL: Record<string, string> = {
  dispatched: "Diteruskan ke OPD",
  in_progress: "Sedang Ditangani",
  awaiting_verification: "Menunggu Pemeriksaan",
  resolved: "Selesai",
  rejected: "Belum Dapat Diproses",
};

export const STATUS_VARIANT: Record<string, string> = {
  dispatched: "warning",
  in_progress: "warning",
  awaiting_verification: "info",
  resolved: "success",
  rejected: "destructive",
};

export type ReportCategory = {
  code: string;
  name: string;
  is_sensitive: boolean;
  requires_evidence?: boolean;
};

export type ReportListItem = {
  code: string;
  status: ReportStatus | string;
  title: string;
  opd_name: string | null;
  category: ReportCategory;
  location: {
    latitude: number | null;
    longitude: number | null;
    address: string | null;
    accuracy_m: number | null;
  };
  is_anonymous: boolean;
  reporter_name: string | null;
  sla: ReportSla;
  responded_by: string | null;
  verifier_name: string | null;
  verified_at: string | null;
  rating: number | null;
  support_count: number;
};

export type ReportLocation = {
  latitude: number | null;
  longitude: number | null;
  address: string | null;
  accuracy_m: number | null;
};

export type ReportSla = {
  received_at: string | null;
  response_due_at: string | null;
  first_responded_at: string | null;
  due_at: string | null;
  resolution_submitted_at: string | null;
  verification_due_at: string | null;
  response_overdue: boolean;
  resolution_overdue: boolean;
  verification_overdue: boolean;
  response_hours: number | null;
  solution_hours: number | null;
};

export type ReportPhoto = {
  kind: string;
  url: string | null;
  source: string;
  captured_at: string;
  suspect: boolean;
  caption?: string | null;
};

export type ReportTimelineEntry = {
  status: ReportStatus | string;
  body: string | null;
  by: string | null;
  at: string;
  /** Catatan antar-petugas — tidak pernah terlihat warga. Server lama tidak mengirimnya. */
  internal?: boolean;
};

export type ReportDetail = {
  code: string;
  status: ReportStatus | string;
  title: string;
  description: string;
  category: ReportCategory;
  opd_name: string | null;
  reporter_name: string | null;
  reporter_phone?: string | null;
  location: ReportLocation;
  is_anonymous: boolean;
  sla: ReportSla;
  responded_by: string | null;
  verifier_name: string | null;
  verified_at: string | null;
  rating: number | null;
  support_count: number;
  photos: ReportPhoto[];
  timeline: ReportTimelineEntry[];
};

export type VerificationQueueItem = ReportListItem & {
  reporter_name: string | null;
};

export type PaginatedLinks = {
  first: string | null;
  last: string | null;
  prev: string | null;
  next: string | null;
};

export type PaginatedMeta = {
  current_page: number;
  from: number | null;
  last_page: number;
  per_page: number;
  to: number | null;
  total: number;
};

export type PaginatedResponse<T> = {
  data: T[];
  links: PaginatedLinks;
  meta: PaginatedMeta;
};
