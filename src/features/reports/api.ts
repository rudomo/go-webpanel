import { api } from "@/lib/api";
import type {
  PaginatedResponse,
  ReportCategory,
  ReportDetail,
  ReportListItem,
  VerificationQueueItem,
} from "./types";

export type ReportListParams = {
  page?: number;
  per_page?: number;
  status?: string;
  category?: string;
  // Backend memakai `q`, bukan `search` — terverifikasi langsung ke
  // api.staff (`?q=wifi` menyaring, `?search=wifi` diabaikan).
  q?: string;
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

// Opsi kategori diturunkan dari laporan yang ada — server belum menyediakan
// endpoint daftar kategori. Batasi halaman agar murah; ganti dengan endpoint
// kategori bila nanti tersedia.
const CATEGORY_SCAN_PAGES = 3;

export async function fetchCategoryOptions(
  token: string,
): Promise<ReportCategory[]> {
  const seen = new Map<string, ReportCategory>();
  let page = 1;
  let lastPage = 1;

  do {
    const res = await fetchReports(token, { page, per_page: 100 });
    for (const report of res.data ?? []) {
      const category = report.category;
      if (category?.code && !seen.has(category.code)) {
        seen.set(category.code, category);
      }
    }
    lastPage = res.meta?.last_page ?? 1;
    page += 1;
  } while (page <= Math.min(lastPage, CATEGORY_SCAN_PAGES));

  return [...seen.values()].sort((a, b) => a.name.localeCompare(b.name));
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
  return api.post(`/reports/${encodeURIComponent(code)}/start`, { body: "in_progress" }, { token });
}

export function submitReport(
  token: string,
  code: string,
  body: { verifier_id: string },
) {
  return api.post(`/reports/${encodeURIComponent(code)}/submit`, {
    ...body,
    body: "awaiting_verification",
  }, {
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

  // Client: path relatif via rewrite (hindari CORS). Server: URL penuh.
  const isClient = typeof window !== "undefined";
  const base = isClient ? "" : (process.env.API_BASE_URL ?? "http://localhost:8000");

  const res = await fetch(
    `${base}/api/v1/staff/aspirations/reports/${encodeURIComponent(code)}/evidence`,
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

export type KeycloakUser = {
  id: string;
  username: string;
  name: string;
  nip: string;
  email: string;
  enabled: boolean;
};

// Pencarian pegawai untuk memilih verifikator — lewat route handler internal
// agar token tidak bocor ke browser.
export async function fetchKeycloakUsers(search: string): Promise<KeycloakUser[]> {
  if (!search || search.trim().length < 2) return [];

  const res = await fetch(
    `/api/keycloak-users?search=${encodeURIComponent(search.trim())}`,
  );

  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(text || `Pencarian gagal (${res.status})`);
  }

  const json = await res.json();
  return json.data ?? [];
}
