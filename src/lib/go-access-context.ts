import { headers } from "next/headers";
import type { GoAccessResult } from "@/lib/go-access";

type GoAccessReason = GoAccessResult["reason"];

type GoAccessContext = {
  // Alasan lolos gerbang menurut /me. Verifikasi hanya untuk "jabatan";
  // bila role dan jabatan sama-sama cocok, backend mencatat "role".
  reason: GoAccessReason;
  // Pegawai lolos gerbang karena role-nya tercantum di GO_ALLOWED_ROLES.
  // Dipakai sebagai gerbang Laporan Warga.
  byRole: boolean;
  // Server memberi izin aspirations.report.verify lewat /me.
  canVerify: boolean;
  // Nama OPD pegawai dari /me (opd.name atau fallback simas.skpd).
  opdName: string | null;
};

function readReason(value: string | null): GoAccessReason {
  if (
    value === "role" ||
    value === "jabatan" ||
    value === "denied" ||
    value === "error"
  ) {
    return value;
  }
  // Tanpa header dari proxy, anggap ditolak — jangan menebak hak dari klien.
  return "denied";
}

function readOpdName(value: string | null): string | null {
  if (!value) return null;
  try {
    const decoded = decodeURIComponent(value).trim();
    return decoded || null;
  } catch {
    // Header rusak tidak boleh menjatuhkan layout — sidebar menampilkan "—".
    return null;
  }
}

// `src/proxy.ts` menulis header ini untuk setiap request panel yang lolos,
// memakai NextResponse.next({ request: { headers } }). Karena itu nilainya
// berasal dari pemeriksaan /me di server, bukan dari header yang dikirim klien,
// dan ditimpa pada setiap request.
export async function readGoAccessContext(): Promise<GoAccessContext> {
  const requestHeaders = await headers();
  return {
    reason: readReason(requestHeaders.get("x-go-panel-access-reason")),
    byRole: requestHeaders.get("x-go-panel-by-role") === "1",
    canVerify: requestHeaders.get("x-go-panel-can-verify") === "1",
    opdName: readOpdName(requestHeaders.get("x-go-panel-opd")),
  };
}
