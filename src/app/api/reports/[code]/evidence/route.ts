import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { checkGoAccess } from "@/lib/go-access";

// Unggah foto bukti ditangani DI SINI, bukan lewat rewrite transparan.
//
// ⚠️ Alasannya kegagalan yang tidak bisa dijelaskan. Lewat rewrite, unggahan
// besar kadang membuat proxy memutus koneksi, dan yang tampil ke petugas hanya
// "Failed to proxy … socket hang up" — tanpa status, tanpa pesan server, tanpa
// jalan keluar. Di sini panel yang menerjemahkan: ia membawa token sesi sendiri
// (tidak ada token di URL atau body), dan galat apa pun sampai ke petugas
// sebagai kalimat yang bisa ditindaklanjuti.
//
// 📌 `API_BASE_URL` di sini dibaca SAAT RUNTIME, bukan ter-bake. Nilai yang
// ter-bake hanya rewrite `next.config.ts` (untuk request dari browser). Kalau
// variabel ini tidak diteruskan ke container — lihat blok `environment:` di
// `docker-compose.prod.yml` — unggah bukti gagal dengan pesan yang menyesatkan.
const API_BASE_URL = process.env.API_BASE_URL ?? "http://localhost:8000";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ code: string }> },
) {
  const session = await auth();
  const token = session?.accessToken;

  if (!token) {
    return fail(401, "unauthenticated", "Sesi tidak valid atau telah berakhir. Silakan masuk kembali.");
  }

  // Superadmin/Executive tidak punya akses data OPD. Gagal memeriksa /me
  // juga ditolak.
  const access = await checkGoAccess(token);
  if (!access.allowed || access.specialRoles.length > 0) {
    return fail(403, "report_access_denied", "Anda tidak memiliki akses ke Laporan Warga.");
  }
  
  const { code } = await params;

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return fail(400, "invalid_upload", "Foto tidak terbaca. Pilih ulang foto JPG atau PNG.");
  }

  const photo = form.get("photo");
  if (!(photo instanceof File) || photo.size === 0) {
    return fail(422, "missing_photo", "Foto bukti belum dipilih.");
  }

  const outbound = new FormData();
  outbound.append("photo", photo, photo.name);

  // ⚠️ `caption` diteruskan meski server BELUM memvalidasi atau menyimpannya.
  // Laravel mengabaikan kolom tak dikenal tanpa mengeluh, jadi ini tidak
  // menggagalkan unggahan — dan begitu kolomnya ada di server, keterangan
  // petugas langsung tersimpan tanpa mengubah panel.
  // Lihat `docs/teknis/rencana/keterangan-foto-bukti-untuk-nawasara.md`.
  const caption = form.get("caption");
  if (typeof caption === "string" && caption.trim()) {
    outbound.append("caption", caption.trim());
  }

  const source = form.get("source");
  outbound.append(
    "source",
    source === "camera" || source === "gallery" ? source : "unknown",
  );

  let upstream: Response;
  try {
    upstream = await fetch(
      `${API_BASE_URL}/api/v1/staff/aspirations/reports/${encodeURIComponent(code)}/evidence`,
      {
        method: "POST",
        headers: { Authorization: `Bearer ${token}`, Accept: "application/json" },
        body: outbound,
      },
    );
  } catch (error) {
    // ECONNRESET di sini berarti server yang memutus, bukan panel. Log agar
    // teknisi punya jejaknya; kalimat di bawah supaya petugas tidak perlu
    // menebak penyebabnya.
    console.error("[evidence] server tidak dapat dihubungi:", error);
    return fail(502, "upstream_unreachable", "Server tidak dapat dihubungi. Foto belum tersimpan — coba lagi.");
  }

  const text = await upstream.text();

  if (!upstream.ok) {
    // Badan jawaban server dibiarkan utuh di log. Galat 500 dari Laravel hanya
    // berarti "ada yang pecah" bagi petugas; untuk teknisi, nama exception dan
    // barisnya ada di sini — tanpa ini, panel hanya bisa melaporkan 500.
    console.error(`[evidence] ${upstream.status} dari server:`, text.slice(0, 2000));

    // Kode galat server diteruskan apa adanya (mis. `evidence_closed` bila
    // laporan sudah tidak sedang ditangani). Jalur khusus untuk foto dari akun
    // yang belum punya tanggapan sudah dihapus: sejak nawasara/aspirations
    // v0.9.22 (BUG-010) server menerima foto itu.
    return NextResponse.json(
      {
        error: {
          code: errorCode(text) ?? "upload_rejected",
          message: messageFrom(text) ?? `Unggah ditolak server (${upstream.status}).`,
        },
      },
      { status: upstream.status },
    );
  }

  let payload: unknown = text;
  try {
    payload = JSON.parse(text);
  } catch {
    // bukan JSON — teruskan apa adanya
  }

  return new NextResponse(typeof payload === "string" ? payload : JSON.stringify(payload), {
    status: upstream.status,
    headers: { "Content-Type": upstream.headers.get("Content-Type") ?? "application/json" },
  });
}

function messageFrom(text: string): string | null {
  try {
    const parsed = JSON.parse(text) as { message?: string; error?: { message?: string } };

    if (parsed?.error?.message) return parsed.error.message;
    if (parsed?.message && parsed.message !== 'Server Error') return parsed.message;

    // "Server Error" bukan penjelasan — lebih baik kalimat yang mengarahkan
    // petugas ke langkah berikutnya.
    return parsed?.message === 'Server Error'
      ? 'Server gagal menyimpan foto. Periksa bagian Foto Bukti Penanganan, lalu coba lagi.'
      : null;
  } catch {
    return text.trim() || null;
  }
}

function errorCode(text: string): string | null {
  try {
    return (JSON.parse(text) as { error?: { code?: string } })?.error?.code ?? null;
  } catch {
    return null;
  }
}

function fail(status: number, code: string, message: string) {
  return NextResponse.json({ error: { code, message } }, { status });
}
