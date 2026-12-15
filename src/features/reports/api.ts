import { api, ApiError } from "@/lib/api";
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
  params: ReportListParams = {},
) {
  const query = toQuery(params);
  return api.get<PaginatedResponse<VerificationQueueItem>>(
    `/reports/verification-queue${query}`,
    { token },
  );
}

/**
 * Kalimat tanggapan saat petugas mulai menangani.
 *
 * ⚠️ `body` di sini adalah TANGGAPAN PUBLIK: tersimpan dengan
 * `is_internal = false` dan tampil di linimasa laporan pada aplikasi warga.
 * Versi sebelumnya mengirim nama status mentah (`"in_progress"`), sehingga
 * warga membaca kata itu seolah pesan dari petugas.
 */
export const START_MESSAGE =
  "Laporan Anda sudah diterima dan sedang ditangani petugas.";

export function startReport(token: string, code: string, body: string = START_MESSAGE) {
  return api.post(`/reports/${encodeURIComponent(code)}/start`, { body }, { token });
}

/**
 * Serahkan hasil penanganan ke Kabid.
 *
 * ⚠️ `body` WAJIB berisi catatan penanganan yang ditulis petugas. Versi
 * sebelumnya mengirim `"awaiting_verification"` dan membuang catatan petugas:
 * Kabid tidak membaca apa yang dikerjakan, dan warga melihat nama status
 * mentah di linimasanya.
 */
export async function submitReport(
  token: string,
  code: string,
  payload: { verifier_nip?: string | null; verifier_id?: string | number | null; body: string },
) {
  // Pemeriksa dipilih dari daftar pemeriksa yang sudah ditetapkan (menu
  // Kelola Pemeriksa / endpoint verifiers). Kirim ID user bila ada; kirim NIP
  // juga bila ada agar backend yang meresolusikan NIP tetap kompatibel.
  // Alias field dipertahankan untuk backend lama (verifier / nip).
  const verifierId = payload.verifier_id ?? undefined;
  const nip = (payload.verifier_nip ?? "").trim();
  if (!verifierId && !nip) {
    throw new Error("Verifikator belum dipilih.");
  }

  const body = payload.body;
  const base: Record<string, string | number> = { body };
  if (nip) {
    base.verifier_nip = nip;
    base.verifier = nip;
    base.nip = nip;
  }
  if (verifierId !== undefined && verifierId !== null && String(verifierId) !== "") {
    base.verifier_id = verifierId;
    if (!base.verifier) base.verifier = String(verifierId);
  }

  const post = (extra: Record<string, string | number>) =>
    api.post(
      `/reports/${encodeURIComponent(code)}/submit`,
      { ...base, ...extra },
      { token },
    );

  try {
    return await post({});
  } catch (error) {
    const message = error instanceof Error ? error.message.toLowerCase() : "";
    const verifierRequired =
      message.includes("verifier") && (message.includes("required") || message.includes("wajib"));

    // Bila sudah punya ID, atau tidak ada NIP untuk diresolusikan, teruskan galat.
    if (!verifierRequired || verifierId || !nip) throw error;

    // Fallback untuk backend lama yang mewajibkan verifier_id (users.id):
    // cari user di daftar verifiers berdasarkan NIP/nama lalu kirim ID-nya.
    const resolvedId = await lookupVerifierId(token, nip, code);
    if (!resolvedId) throw error;

    return await post({ verifier_id: resolvedId, verifier: String(resolvedId) });
  }
}

async function lookupVerifierId(token: string, nip: string, reportCode: string): Promise<string | number | null> {
  try {
    const params = new URLSearchParams();
    params.set("search", nip);
    params.set("report", reportCode);
    const res = await api.get<{ data?: Array<{ id?: string | number; nip?: string | null; username?: string | null }> }>(
      `/verifiers?${params.toString()}`,
      { token },
    );
    const rows = res.data ?? [];
    // `/verifiers` tidak mengirim `nip` maupun `username`, jadi pencocokan
    // persis hampir selalu gagal. Baris pertama hanya dipakai bila ia
    // SATU-SATUNYA hasil: mengambil "yang pertama" dari beberapa nama berarti
    // menyerahkan laporan ke Kabid yang tidak dipilih petugas.
    const match =
      rows.find((r) => String(r.nip ?? "") === nip || String(r.username ?? "") === nip) ??
      (rows.length === 1 ? rows[0] : undefined);
    return match?.id ?? null;
  } catch {
    return null;
  }
}

/**
 * Catatan internal antar-petugas: tidak mengubah status, tidak terlihat warga,
 * tidak mengirim notifikasi. Untuk koordinasi yang sebelumnya terjadi di WA.
 */
export function addInternalNote(token: string, code: string, body: string) {
  return api.post(`/reports/${encodeURIComponent(code)}/notes`, { body: body.trim() }, { token });
}

export type OpdOption = { id: number; code: string; name: string };

/** Daftar OPD tujuan pengalihan. Butuh izin `aspirations.report.reassign`. */
export async function fetchOpds(token: string): Promise<OpdOption[]> {
  const res = await api.get<{ data: OpdOption[] }>(`/opds`, { token });
  return res.data ?? [];
}

/**
 * Alihkan laporan salah tujuan ke OPD lain (admin OPD & Kabid).
 *
 * SLA TIDAK dimulai ulang, warga diberi tahu, dan `reason` disimpan sebagai
 * catatan internal untuk dinas tujuan — semuanya diatur server.
 */
export function rerouteReport(token: string, code: string, opdId: number, reason: string) {
  return api.post(
    `/reports/${encodeURIComponent(code)}/reroute`,
    { opd_id: opdId, reason: reason.trim() },
    { token },
  );
}

type ReportPhoto = NonNullable<ReportDetail["photos"]>[number];

/**
 * Unggah foto bukti lalu serahkan ke Kabid — SATU-SATUNYA jalur serah-terima.
 *
 * Dipakai kedua tampilan laporan. Sebelumnya masing-masing menulis urutannya
 * sendiri, dan keduanya lambat laun berbeda.
 *
 * Urutan: unggah dulu, baru serahkan — gagal unggah membatalkan serah-terima,
 * karena foto bukti satu-satunya barang yang diperiksa Kabid.
 *
 * ⚠️ Tidak ada lagi jalur "serahkan dulu, unggah belakangan". Dulu Nawasara
 * menolak foto dari akun yang belum punya tanggapan di laporan itu (422
 * `response_required`, mis. laporan dimulai admin OPD), dan jalur itu
 * menambalnya. Sejak nawasara/aspirations v0.9.22 (BUG-010) server menerima
 * foto tersebut, dan hanya selama laporan `in_progress`: mengunggah sesudah
 * menyerahkan kini justru DITOLAK (`evidence_closed`).
 */
export async function submitWithEvidence(
  token: string,
  code: string,
  input: {
    verifierNip?: string | null;
    verifierId?: string | number | null;
    note: string;
    file: File;
    caption?: string;
  },
): Promise<{ photo: ReportPhoto | null }> {
  // Pemeriksa dipilih dari daftar pemeriksa yang sudah ditetapkan (Kelola
  // Pemeriksa). Kirim ID user bila ada; NIP tetap diteruskan bila tersedia
  // untuk kompatibilitas backend yang meresolusikan NIP.
  const submit = () =>
    submitReport(token, code, {
      verifier_nip: input.verifierNip ?? undefined,
      verifier_id: input.verifierId ?? undefined,
      body: input.note.trim(),
    });

  const lastEvidence = (detail: ReportDetail | null) => {
    const photos = (detail?.photos ?? []).filter((p) => p.kind === "evidence" && p.url);
    return photos[photos.length - 1] ?? null;
  };

  let updated: ReportDetail | null;
  try {
    updated = await uploadEvidence(code, input.file, input.caption);
  } catch (error) {
    if (error instanceof EvidenceUploadError) {
      throw new Error(`Foto bukti gagal diunggah (${error.message}). Laporan belum diserahkan.`);
    }
    throw error;
  }

  await submit();
  return { photo: lastEvidence(updated) };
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

/**
 * Unggah foto bukti penanganan.
 *
 * ⚠️ Lewat route handler panel (`/api/reports/{code}/evidence`), bukan lewat
 * rewrite transparan. Rewrite memutus koneksi pada unggahan besar dan petugas
 * hanya melihat "Failed to proxy … socket hang up" — tanpa status, tanpa pesan
 * server. Route handler memakai token sesi di sisi server, jadi token pun
 * tidak perlu ikut ke browser.
 */
export async function uploadEvidence(
  code: string,
  file: File,
  caption?: string,
): Promise<ReportDetail | null> {
  const buildForm = () => {
    const form = new FormData();
    form.append("photo", file);

    // ⚠️ Dikirim meski server BELUM menyimpannya — lihat
    // `docs/teknis/rencana/keterangan-foto-bukti-untuk-nawasara.md`.
    // Laravel mengabaikan kolom tak dikenal tanpa mengeluh, jadi ini aman
    // dikirim sekarang dan langsung bekerja begitu server menerimanya.
    if (caption?.trim()) form.append("caption", caption.trim());

    // ⚠️ `source` menyatakan dari mana fotonya berasal, dan server menerima
    // `camera`/`gallery`/`unknown`. Panel dipakai di komputer kantor: petugas
    // memilih berkas, bukan memotret. Mengirim `gallery` apa adanya lebih jujur
    // daripada membiarkan server menebaknya sebagai `unknown`, dan membedakan
    // bukti yang diunggah petugas dari foto kamera warga di aplikasi.
    form.append("source", "gallery");
    return form;
  };

  const send = () =>
    fetch(`/api/reports/${encodeURIComponent(code)}/evidence`, {
      method: "POST",
      body: buildForm(),
    });

  const res = await send();
  const text = await res.text().catch(() => "");

  if (!res.ok) {
    if (res.status === 401) {
      // Biarkan pemanggil melakukan refresh sesi + retry (withTokenRefresh).
      throw new ApiError(401, messageFrom(text) ?? "Sesi berakhir. Silakan masuk kembali.", text);
    }
    throw new EvidenceUploadError(
      messageFrom(text) ?? `Unggah gagal (${res.status})`,
      errorCodeFrom(text),
    );
  }

  // Server menjawab laporan yang sudah terisi foto barunya, jadi URL foto
  // bukti yang baru dapat dibuka petugas dari sini.
  try {
    const parsed = JSON.parse(text) as { data?: ReportDetail };
    return parsed.data ?? null;
  } catch {
    return null;
  }
}

function messageFrom(text: string): string | null {
  try {
    const parsed = JSON.parse(text) as { message?: string; error?: { message?: string } };
    return parsed?.error?.message ?? parsed?.message ?? null;
  } catch {
    return text.trim() || null;
  }
}

/**
 * Galat unggah bukti yang membawa kode galat dari route panel.
 *
 * Kodenya diteruskan dari server (mis. `evidence_closed`, `upload_rejected`),
 * supaya pemanggil dapat membedakan penyebab tanpa mengurai kalimatnya.
 */
export class EvidenceUploadError extends Error {
  readonly code: string | null;

  constructor(message: string, code: string | null) {
    super(message);
    this.name = "EvidenceUploadError";
    this.code = code;
  }
}

function errorCodeFrom(text: string): string | null {
  try {
    const parsed = JSON.parse(text) as { error?: { code?: string } };
    return parsed?.error?.code ?? null;
  } catch {
    return null;
  }
}

export type Verifier = {
  id: string;
  name: string;
  email: string | null;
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
 * Sumbernya `/opd/members` (sama dengan menu Kelola Pemeriksa) lalu disaring
 * ke pegawai yang `is_verifier === true`. Ini sengaja agar daftar verifikator
 * modal submit konsisten dengan penetapan Kelola Pemeriksa.
 *
 * ⚠️ Endpoint `/opd/members` digembok izin `aspirations.verifier.manage` di
 * server. Akibatnya user non-admin (tanpa izin kelola pemeriksa) bisa mendapat
 * 403 — risiko diterima (opsi A). Untuk user yang diizinkan, endpoint ini
 * adalah sumber yang paling konsisten dengan Kelola Pemeriksa.
 */
export async function fetchVerifiers(
  token: string,
  search: string,
  _reportCode?: string,
): Promise<VerifierResult> {
  const res = await api.get<{
    data?: Array<{ id?: string | number; name?: string; email?: string | null; is_verifier?: boolean }>;
    meta?: { reason?: string };
  }>(`/opd/members`, { token, cache: "no-store" });

  const q = search.trim().toLowerCase();
  const verifiers = (res.data ?? [])
    .filter((m) => m.is_verifier === true)
    .filter((m) => {
      if (!q) return true;
      const hay = `${m.name ?? ""} ${m.email ?? ""}`.toLowerCase();
      return hay.includes(q);
    })
    .map((m) => ({
      id: String(m.id ?? ""),
      name: (m.name ?? "").trim() || "Tanpa nama",
      email: m.email ?? null,
      nip: null,
      opd_name: null,
      membership: "member" as const,
    }));

  let reason: VerifierResult["reason"];
  if (verifiers.length === 0) {
    const anyVerifier = (res.data ?? []).some((m) => m.is_verifier === true);
    reason = res.meta?.reason === "not_linked_to_opd"
      ? "not_linked_to_opd"
      : anyVerifier
        ? "no_match"
        : "no_verifier_in_opd";
  }

  return { data: verifiers, reason };
}




/**
 * Satu baris direktori SIMAS dari `GET /api/v1/staff/registry/opd/employees`.
 *
 * Bentuknya sengaja dibaca longgar: server boleh menambah kolom atau
 * mengirim null. Field `nip` adalah kuncinya — bukan `id`, karena endpoint
 * ini tidak mengirim ID.
 */
export type OpdEmployee = {
  nip: string;
  name: string;
  jabatan: string | null;
  jenis_jabatan: string | null;
  is_struktural: boolean;
  unit: string | null;
  synced_at: string | null;
};

export type OpdEmployeeResult = {
  data: OpdEmployee[];

  /**
   * Alasan daftar kosong:
   * - `not_linked_to_opd` — akun belum tertaut ke OPD mana pun;
   * - `jabatan_not_configured` — `GO_ALLOWED_JABATAN` belum diisi di server;
   * - `no_match` — tidak ada pegawai yang jabatannya cocok / kata kuncinya.
   */
  reason?:
    | "not_linked_to_opd"
    | "jabatan_not_configured"
    | "no_match";

  meta?: {
    opd?: string | null;
    current_page?: number;
    last_page?: number;
    total?: number;
  };
};

/**
 * Calon pemeriksa dari direktori SIMAS, sudah disaring jabatannya di server.
 *
 * ⚠️ **Tanpa token.** Route handler panel yang mengambil token dari cookie
 * sesi, lalu memanggil Registry atas nama petugas. Komponen client tidak
 * perlu — dan tidak boleh — memegang token hanya untuk mencari nama.
 *
 * Hasilnya masih berupa NIP. Resolusi NIP → `verifier_id` dilakukan lewat
 * `resolveVerifierByNip()` saat pegawai dipilih, karena `POST /submit`
 * menuntut `users.id`, bukan NIP.
 */
export async function fetchOpdEmployees(
  search: string,
  page = 1,
): Promise<OpdEmployeeResult> {
  const params = new URLSearchParams();
  if (search.trim()) params.set("q", search.trim());
  if (page > 1) params.set("page", String(page));

  const query = params.toString();
  const res = await fetch(`/api/opd/employees${query ? `?${query}` : ""}`, {
    headers: { Accept: "application/json" },
    cache: "no-store",
  });

  if (!res.ok) {
    let message = `Gagal memuat daftar pegawai (${res.status}).`;
    try {
      const body = (await res.json()) as { message?: unknown };
      if (typeof body.message === "string" && body.message.trim()) {
        message = body.message.trim();
      }
    } catch {
      // Pesan bawaan sudah cukup.
    }
    throw new Error(message);
  }

  const body = (await res.json()) as {
    data?: OpdEmployee[];
    meta?: OpdEmployeeResult["meta"] & { reason?: OpdEmployeeResult["reason"] };
  };

  return {
    data: body.data ?? [],
    reason: body.meta?.reason,
    meta: body.meta,
  };
}
