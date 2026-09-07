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
  body: { verifier_id: string; body: string },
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
    // Body error sering berbentuk JSON ({"message": "..."}) — tampilkan
    // `message`-nya, bukan teks mentah/HMTL. Setara dengan api client.
    const text = await res.text().catch(() => "");
    let message = text;
    try {
      const parsed = JSON.parse(text);
      if (parsed && typeof parsed.message === "string") message = parsed.message;
    } catch {
      // bukan JSON — biarkan teks mentah
    }
    throw new Error(message || `Unggah gagal (${res.status})`);
  }
}

export type Verifier = {
  id: string;
  name: string;
  email: string;
  nip?: string | null;

  /** Nama OPD-nya. Null bila pegawai itu belum tertaut ke OPD mana pun. */
  opd_name: string | null;

  /** `member` bila sudah tertaut OPD, `unlinked` bila belum. */
  membership: "member" | "unlinked";
};

export type VerifierResult = {
  data: Verifier[];

  /**
   * Alasan daftarnya kosong — dikirim server hanya saat memang kosong.
   *
   * ⚠️ Membedakan dua keadaan yang tampak sama di layar: `no_match` berarti
   * pencariannya tidak menemukan apa pun, `no_verifier_in_opd` berarti belum
   * ada seorang pun di OPD ini yang berperan pemeriksa. Yang kedua bukan salah
   * ketik warga, dan tidak akan membaik betapa pun ia mengubah kata kuncinya.
   */
  reason?: "no_match" | "no_verifier_in_opd" | "not_linked_to_opd";
};

/**
 * Calon pemeriksa untuk sebuah laporan.
 *
 * ⚠️ **Server yang menyaring, bukan panel.** Aturannya empat — wajib dipilih,
 * bukan diri sendiri, harus aktif, dan se-OPD bila keduanya punya keanggotaan —
 * dan seluruhnya ditegakkan ulang saat menyimpan
 * (`ReportWorkflow::assertVerifierUsable`). Menyalin aturan itu ke panel berarti
 * dua salinan yang lambat laun berbeda; petugas lalu memilih nama yang pasti
 * ditolak, dan baru tahu setelah mengunggah bukti dan menulis catatan.
 *
 * ⚠️ **Memakai token petugas.** Versi sebelumnya memanggil `/keycloak/users`
 * lewat route handler internal dengan token statis di `.env`, yang berarti
 * siapa pun yang dapat membuka panel dapat menelusuri seluruh direktori pegawai
 * se-kabupaten.
 */
export async function fetchVerifiers(
  token: string,
  search: string,
  reportCode?: string,
): Promise<VerifierResult> {
  const params = new URLSearchParams();
  if (search.trim()) params.set("search", search.trim());
  if (reportCode) params.set("report", reportCode);

  const query = params.toString();
  const res = await api.get<VerifierResult & { meta?: { reason?: string } }>(
    `/verifiers${query ? `?${query}` : ""}`,
    { token },
  );

  return {
    data: res.data ?? [],
    reason: res.meta?.reason as VerifierResult["reason"],
  };
}

/**
 * Apakah akun yang sedang login tercatat sebagai pemeriksa di OPD-nya.
 *
 * Mencari NIP sendiri (fallback surel) lewat `/verifiers` — yang mendaftar siapa
 * yang berhak memverifikasi. Server yang memutuskan; panel tidak menyalin satu
 * pun aturan verifikator.
 *
 * ⚠️ Menghasilkan `null` pula saat permintaan gagal — mengira "bukan pemeriksa"
 * lebih aman daripada menampilkan menu verifikasi kepada yang tidak berhak.
 */
export async function findSelfAsVerifier(
  token: string,
  opts: { nip?: string | null; email?: string | null },
): Promise<Verifier | null> {
  const search = opts.nip?.trim() ?? opts.email?.trim();
  if (!search) return null;

  const res = await fetchVerifiers(token, search);
  if (!res.data.length) return null;

  return (
    res.data.find((v) => opts.nip && v.nip === opts.nip) ??
    res.data.find((v) => opts.email && v.email === opts.email) ??
    null
  );
}
