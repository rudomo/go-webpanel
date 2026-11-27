import { createHmac, timingSafeEqual } from "node:crypto";
import type { GoIdentity } from "@/lib/go-access";

export const DENIED_IDENTITY_COOKIE = "go_denied_identity";

// Identitas hanya dipakai untuk satu modal, jadi cookie-nya sengaja umur pendek.
// httpOnly mencegah skrip peramban membaca/mengubahnya; tanda tangan HMAC
// memastikan nilai yang dikirim memang dibuat oleh server.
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
