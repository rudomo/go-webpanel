import { api } from "@/lib/api";
import type {
  PaginatedResponse,
  ReportDetail,
  ReportListItem,
  VerificationQueueItem,
} from "./types";

export type ReportListParams = {
  page?: number;
  per_page?: number;
  status?: string;
  category?: string;
  search?: string;
};

function toQuery(params: Record<string, string | number | undefined>): string {
  const entries = Object.entries(params).filter(
    ([, v]) => v !== undefined && v !== "",
  );
  if (entries.length === 0) return "";
  return "?" + new URLSearchParams(entries.map(([k, v]) => [k, String(v)])).toString();
}

export function fetchReports(
  token: string,
  params: ReportListParams = {},
) {
  const query = toQuery(params);
  return api.get<PaginatedResponse<ReportListItem>>(`/reports${query}`, {
    token,
  });
}

export async function fetchReportDetail(token: string, code: string) {
  const res = await api.get<{ data: ReportDetail }>(`/reports/${encodeURIComponent(code)}`, {
    token,
  });
  return res.data;
}

export function fetchVerificationQueue(
  token: string,
  params: { page?: number; per_page?: number } = {},
) {
  const query = toQuery(params);
  return api.get<PaginatedResponse<VerificationQueueItem>>(
    `/reports/verification-queue${query}`,
    { token },
  );
}

export function startReport(token: string, code: string) {
  return api.post(`/reports/${encodeURIComponent(code)}/start`, {}, { token });
}

export function submitReport(
  token: string,
  code: string,
  body: { note: string; kabid_email: string },
) {
  return api.post(`/reports/${encodeURIComponent(code)}/submit`, body, {
    token,
  });
}

export function approveReport(token: string, code: string, note?: string) {
  return api.post(
    `/reports/${encodeURIComponent(code)}/approve`,
    { note },
    { token },
  );
}

export function rejectReport(token: string, code: string, reason: string) {
  return api.post(
    `/reports/${encodeURIComponent(code)}/reject`,
    { reason },
    { token },
  );
}

export async function uploadEvidence(
  token: string,
  code: string,
  file: File,
  caption?: string,
) {
  const form = new FormData();
  form.append("photo", file);
  if (caption) form.append("caption", caption);

  const res = await fetch(
    `${process.env.API_BASE_URL ?? "http://localhost:8000"}/api/v1/staff/aspirations/reports/${encodeURIComponent(code)}/evidence`,
    {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` },
      body: form,
    },
  );

  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(text || `Unggah gagal (${res.status})`);
  }
}
