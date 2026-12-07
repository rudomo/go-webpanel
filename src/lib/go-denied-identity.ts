import { createHmac, timingSafeEqual } from "node:crypto";
import type { GoIdentity } from "@/lib/go-access";

export const DENIED_IDENTITY_COOKIE = "go_denied_identity";
export const DENIED_DIAGNOSTIC_COOKIE = "go_denied_diag";

// Identitas/diagnostik hanya dipakai untuk satu modal, jadi cookie-nya sengaja
// umur pendek. httpOnly mencegah skrip peramban membaca/mengubahnya; tanda
// tangan HMAC memastikan nilai yang dikirim memang dibuat oleh server.
export const DENIED_IDENTITY_COOKIE_OPTIONS = {
  httpOnly: true,
  sameSite: "lax" as const,
  secure: process.env.NODE_ENV === "production",
  path: "/",
  maxAge: 10 * 60,
};

const MAX_FIELD_LENGTH = 200;

function signature(payload: string): Buffer {
  return createHmac("sha256", process.env.AUTH_SECRET ?? "")
    .update(payload)
    .digest();
}

export function encodeDeniedIdentity(identity: GoIdentity): string {
  const payload = Buffer.from(JSON.stringify(identity)).toString("base64url");
  return `${payload}.${signature(payload).toString("base64url")}`;
}

// Diagnostik penolakan akses: aman ditampilkan (kode + pesan singkat), TANPA
// token/isi respons backend. Disimpan di cookie bertanda tangan yang sama.
export type DeniedDiagnostic = {
  reason: string;
  detail?: string;
  message?: string;
  at: string;
};

const MAX_REASON_LENGTH = 80;
const MAX_MESSAGE_LENGTH = 300;

export function encodeDeniedDiagnostic(diag: DeniedDiagnostic): string {
  const payload = Buffer.from(JSON.stringify(diag)).toString("base64url");
  return `${payload}.${signature(payload).toString("base64url")}`;
}

export function decodeDeniedDiagnostic(raw: string | undefined): DeniedDiagnostic | null {
  if (!raw) return null;
  const [payload, receivedSignature, extra] = raw.split(".");
  if (!payload || !receivedSignature || extra !== undefined) return null;
  const received = Buffer.from(receivedSignature, "base64url");
  const expected = signature(payload);
  if (received.length !== expected.length || !timingSafeEqual(received, expected)) return null;
  try {
    const parsed: unknown = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    if (typeof parsed !== "object" || parsed === null) return null;
    const data = parsed as Record<string, unknown>;
    const reason = typeof data.reason === "string" ? data.reason.trim().slice(0, MAX_REASON_LENGTH) : "";
    if (!reason) return null;
    const detail = typeof data.detail === "string" ? data.detail.trim().slice(0, MAX_REASON_LENGTH) : undefined;
    const message = typeof data.message === "string" ? data.message.trim().slice(0, MAX_MESSAGE_LENGTH) : undefined;
    const at = typeof data.at === "string" ? data.at : new Date().toISOString();
    return { reason, detail, message, at };
  } catch {
    return null;
  }
}

// Kolom boleh kosong (pegawai belum tertaut OPD, misalnya). Modal akan
// menampilkan "—" untuk nilai yang tidak tersedia.
function textField(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const text = value.trim();
  return text.length <= MAX_FIELD_LENGTH ? text : null;
}

export function decodeDeniedIdentity(raw: string | undefined): GoIdentity | null {
  if (!raw) return null;

  const [payload, receivedSignature, extra] = raw.split(".");
  if (!payload || !receivedSignature || extra !== undefined) return null;

  const received = Buffer.from(receivedSignature, "base64url");
  const expected = signature(payload);
  if (
    received.length !== expected.length ||
    !timingSafeEqual(received, expected)
  ) {
    return null;
  }

  try {
    const parsed: unknown = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    if (typeof parsed !== "object" || parsed === null) return null;

    const data = parsed as Record<string, unknown>;
    const nip = textField(data.nip);
    const nama = textField(data.nama);
    const opd = textField(data.opd);
    if (nip === null || nama === null || opd === null) return null;

    return { nip, nama, opd };
  } catch {
    return null;
  }
}
