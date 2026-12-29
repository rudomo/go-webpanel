import { api } from "@/lib/api";
import { getSpecialRoles, type SpecialRole } from "@/lib/special-access";

export type GoIdentity = {
  nip: string;
  nama: string;
  opd: string;
};

// Bentuk `data` dari GET /api/v1/staff/aspirations/me. Peran/izin berasal dari
// Spatie di Nawasara, jabatan dari direktori SIMAS — bukan klaim JWT.
// Kolom sengaja dibaca longgar: server boleh menambah kolom atau mengirim null.
type StaffMeData = {
  nip?: unknown;
  name?: unknown;
  opd?: { name?: unknown } | null;
  simas?: { jabatan?: unknown; nama?: unknown; skpd?: unknown } | null;
  roles?: unknown;
  permissions?: unknown;
};

type StaffMeResponse = {
  data?: StaffMeData | null;
};

export type GoAccessResult = {
  allowed: boolean;
  reason: "special" | "role" | "jabatan" | "denied" | "error";
  // Area Superadmin/Executive yang boleh dibuka. Bila terisi, akun ini tidak
  // memakai panel OPD.
  specialRoles: SpecialRole[];
  // Identitas pemanggil dipakai modal penolakan. Bisa kosong bila /me gagal
  // atau pengguna belum punya data kepegawaian.
  identity: GoIdentity | null;
  // Khusus akses Laporan Warga: hanya pegawai yang masuk lewat
  // GO_ALLOWED_ROLES yang boleh melihat/menangani daftar laporan.
  byRole: boolean;
  // Izin verifikasi menurut server (`aspirations.report.verify`). Panel
  // memakai ini untuk mengaktifkan tombol Setujui/Kembalikan.
  canVerify: boolean;
  // Kode diagnostik aman untuk ditampilkan di layar login saat akses ditolak.
  // Tidak berisi token, isi respons backend, atau rahasia.
  detail?: "allowlist_empty" | "no_matching_role_or_jabatan" | "me_request_failed" | "missing_access_token";
  // Pesan teknis singkat (tanpa token/rahasia) untuk membantu diagnosa di layar login.
  message?: string;
};

// Daftar di .env.local ditulis sebagai teks dipisah koma, lalu diurai menjadi
// array di sini. Spasi di sekitar koma dibuang dan huruf disamakan.
function parseList(raw: string | undefined): string[] {
  return (raw ?? "")
    .split(",")
    .map((item) => item.trim().toLowerCase())
    .filter(Boolean);
}

function matches(value: unknown, allowed: string[]): boolean {
  if (allowed.length === 0 || typeof value !== "string") return false;
  const text = value.trim().toLowerCase();
  return text.length > 0 && allowed.includes(text);
}

function asText(value: unknown): string {
  return typeof value === "string" && value.trim() ? value.trim() : "";
}

// OPD Nawasara yang paling akurat; bila belum tertaut, direktori SIMAS masih
// menyimpan SKPD. Keduanya bisa null — panel tidak boleh menebak.
function extractIdentity(data: StaffMeData | null | undefined): GoIdentity {
  return {
    nip: asText(data?.nip),
    nama: asText(data?.name) || asText(data?.simas?.nama),
    opd: asText(data?.opd?.name) || asText(data?.simas?.skpd),
  };
}

// Izin yang ditegakkan controller verifikasi di backend. Peran Spatie lain
// tidak cukup untuk menyetujui laporan.
const VERIFY_PERMISSION = "aspirations.report.verify";

// Murni tanpa HTTP, supaya aturannya bisa diuji terpisah dari jaringan.
export function evaluateGoAccess(
  account: StaffMeData | null | undefined,
  allowedRoles: string[],
  allowedJabatan: string[],
): GoAccessResult {
  const identity = extractIdentity(account);
  const roles = Array.isArray(account?.roles) ? account.roles : [];
  const permissions = Array.isArray(account?.permissions) ? account.permissions : [];

  const canVerify = permissions.some((permission) =>
    matches(permission, [VERIFY_PERMISSION]),
  );

  // Superadmin/Executive tidak melewati gerbang OPD.
  const specialRoles = getSpecialRoles(roles);
  if (specialRoles.length > 0) {
    return {
      allowed: true,
      reason: "special",
      specialRoles,
      identity,
      byRole: false,
      canVerify: false,
    };
  }

  if (allowedRoles.length === 0 && allowedJabatan.length === 0) {
    console.error(
      "Akses GO Dashboard ditolak: GO_ALLOWED_ROLES dan GO_ALLOWED_JABATAN belum diisi.",
    );
    return {
      allowed: false,
      reason: "denied",
      specialRoles,
      identity,
      byRole: false,
      canVerify,
      detail: "allowlist_empty",
    };
  }

  // Role lebih dulu. Bila keduanya cocok, alasan tetap `role` dan panel tidak
  // membuka Verifikasi — sesuai aturan "hanya alasan jabatan".
  const byJabatan = matches(account?.simas?.jabatan, allowedJabatan);
  const byRole = roles.some((role) => matches(role, allowedRoles));

  if (byRole) {
    return {
      allowed: true,
      reason: "role",
      specialRoles,
      identity,
      byRole: true,
      canVerify,
    };
  }

  if (byJabatan) {
    return {
      allowed: true,
      reason: "jabatan",
      specialRoles,
      identity,
      byRole: false,
      canVerify,
    };
  }

  const jabatan = asText(account?.simas?.jabatan) || "-";
  const roleList = roles
    .filter((r): r is string => typeof r === "string" && r.trim().length > 0)
    .join(", ") || "-";
  return {
    allowed: false,
    reason: "denied",
    specialRoles,
    identity,
    byRole: false,
    canVerify,
    detail: "no_matching_role_or_jabatan",
    message: `jabatan=${jabatan}; roles=${roleList}`,
  };
}

export async function checkGoAccess(token: string): Promise<GoAccessResult> {
  const allowedRoles = parseList(process.env.GO_ALLOWED_ROLES);
  const allowedJabatan = parseList(process.env.GO_ALLOWED_JABATAN);

  try {
    // Dipanggil di server — token tidak pernah dikirim ke peramban.
    const me = await api.get<StaffMeResponse>("/me", {
      token,
      cache: "no-store",
    });
    return evaluateGoAccess(me?.data, allowedRoles, allowedJabatan);
  } catch (error) {
    // Jangan mencatat token atau isi respons backend, cukup alasan teknisnya.
    const message = error instanceof Error ? error.message : String(error);
    console.error("Gagal memeriksa akses GO Dashboard:", message);
    return {
      allowed: false,
      reason: "error",
      specialRoles: [],
      identity: null,
      byRole: false,
      canVerify: false,
      detail: "me_request_failed",
      message,
    };
  }
}
