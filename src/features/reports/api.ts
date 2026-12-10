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
  payload: { verifier_nip: string; body: string },
) {
  // Verifikator dipilih dari Registry SIMAS (disaring jabatan). Kirim NIP.
  // Backend acuan (nawasara-dev) menerima `verifier_nip` dan meresolusikan
  // NIP -> user. Backend aktif yang lebih lama bisa memakai nama field lain
  // (`verifier` / `verifier_id`) atau mewajibkan ID user — jadi kirim alias
  // aman dan coba resolusi ID user lewat daftar /verifiers (bukan endpoint
  // /verifiers/resolve) hanya bila server menolak karena field verifikator.
  const nip = payload.verifier_nip.trim();
  if (!nip) {
    throw new Error("Verifikator belum dipilih.");
  }

  const body = payload.body;

  const post = (extra: Record<string, string | number>) =>
    api.post(
      `/reports/${encodeURIComponent(code)}/submit`,
      { verifier_nip: nip, verifier: nip, nip, ...extra, body },
      { token },
    );

  try {
    return await post({});
  } catch (error) {
    const message = error instanceof Error ? error.message.toLowerCase() : "";
    const verifierRequired =
      message.includes("verifier") && (message.includes("required") || message.includes("wajib"));

    if (!verifierRequired) throw error;

    // Fallback untuk backend lama yang mewajibkan verifier_id (users.id):
    // cari user di daftar verifiers berdasarkan NIP/nama lalu kirim ID-nya.
    // Ini bukan endpoint /verifiers/resolve.
    const resolvedId = await lookupVerifierId(token, nip, code);
    if (!resolvedId) throw error;

    return await post({ verifier_id: resolvedId });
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
 * sendiri, dan hanya satu yang punya jalur cadangan di bawah; admin yang
 * membuka laporan lewat tampilan lain tetap gagal mengunggah.
 *
 * Urutan: unggah dulu, baru serahkan — gagal unggah membatalkan serah-terima,
 * karena foto bukti satu-satunya barang yang diperiksa Kabid.
 *
 * Kecuali bila server menolak karena akun ini BELUM PUNYA TANGGAPAN di laporan
 * itu (`evidence_anchor_missing`: laporan dimulai petugas lain, mis. admin OPD
 * yang meneruskan). Foto bukti ditempelkan ke tanggapan terakhir pengunggah,
 * jadi laporan diserahkan DULU (membuat tanggapan), lalu unggah diulang.
 */
export async function submitWithEvidence(
  token: string,
  code: string,
  input: { verifierNip: string; note: string; file: File; caption?: string },
): Promise<{ photo: ReportPhoto | null }> {
  // Verifikator dipilih dari Registry SIMAS (disaring GO_ALLOWED_JABATAN).
  // Kirim NIP; backend meresolusikan NIP -> pemeriksa.
  const submit = () =>
    submitReport(token, code, {
      verifier_nip: input.verifierNip,
      body: input.note.trim(),
    });

  const lastEvidence = (detail: ReportDetail | null) => {
    const photos = (detail?.photos ?? []).filter((p) => p.kind === "evidence" && p.url);
    return photos[photos.length - 1] ?? null;
  };

  try {
    const updated = await uploadEvidence(code, input.file, input.caption);
    await submit();
    return { photo: lastEvidence(updated) };
  } catch (error) {
    if (!(error instanceof EvidenceUploadError) || error.code !== "evidence_anchor_missing") {
      if (error instanceof EvidenceUploadError) {
        throw new Error(`Foto bukti gagal diunggah (${error.message}). Laporan belum diserahkan.`);
      }
      throw error;
    }
  }

  await submit();
  try {
    const updated = await uploadEvidence(code, input.file, input.caption);
    return { photo: lastEvidence(updated) };
  } catch (retryError) {
    const reason = retryError instanceof Error ? retryError.message : "tidak diketahui";
    throw new Error(`Laporan sudah diserahkan, tetapi foto bukti gagal diunggah (${reason}).`);
  }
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

  const res = await fetch(`/api/reports/${encodeURIComponent(code)}/evidence`, {
    method: "POST",
    body: form,
  });

  const text = await res.text().catch(() => "");

  if (!res.ok) {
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
 * Kode itu yang membedakan "server menolak karena belum ada tanggapan petugas"
 * (`evidence_anchor_missing`, kuirk backend lama) dari kegagalan sungguhan —
 * lihat `handleSubmitToValidator`.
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
