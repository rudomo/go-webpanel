// ⚠️ Khusus server: memakai NAWASARA_API_TOKEN. Jangan diimpor komponen client.
import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { checkGoAccess } from "@/lib/go-access";
import type { Employee, Opd } from "@/features/superadmin/types";

type Result<T> =
  | { ok: true; data: T }
  | { ok: false; status: number; message: string };

async function call<T>(path: string, method = "GET"): Promise<Result<T>> {
  const base = process.env.API_BASE_URL;
  const token = process.env.NAWASARA_API_TOKEN;
  if (!base || !token) {
    return { ok: false, status: 500, message: "Konfigurasi API belum diisi di server." };
  }

  try {
    const res = await fetch(`${base}/api/v1/aspirations/opds${path}`, {
      method,
      headers: { Authorization: `Bearer ${token}`, Accept: "application/json" },
      cache: "no-store",
      signal: AbortSignal.timeout(15000),
    });
    const body = await res.json().catch(() => null);
    if (!res.ok || !body?.data) {
      console.error(`Nawasara ${method} gagal: ${res.status}`);
      return { ok: false, status: res.ok ? 502 : res.status, message: body?.message ?? "Permintaan ke server gagal." };
    }
    return { ok: true, data: body.data as T };
  } catch {
    return { ok: false, status: 502, message: "Server tidak dapat dihubungi." };
  }
}

const seg = encodeURIComponent;

export const listOpds = () => call<Opd[]>("");
export const getOpd = (code: string) => call<Opd>(`/${seg(code)}`);
export const getEmployee = (code: string, nip: string) =>
  call<Employee>(`/${seg(code)}/employees/${seg(nip)}`);

export type RouteContext = { params: Promise<{ code: string; nip: string }> };

// Gerbang route handler: wajib Superadmin, dan parameternya harus wajar.
export async function superadminRequest<T>(
  { params }: RouteContext,
  run: (code: string, nip: string) => Promise<Result<T>>,
) {
  const session = await auth();
  if (!session?.accessToken || session.error) {
    return NextResponse.json({ message: "Sesi berakhir. Silakan masuk kembali." }, { status: 401 });
  }
  // Route handler di luar matcher proxy, jadi role ditanyakan ulang di sini.
  const access = await checkGoAccess(session.accessToken);
  if (!access.specialRoles.includes("superadmin")) {
    return NextResponse.json({ message: "Akses ditolak." }, { status: 403 });
  }

  const { code, nip } = await params;
  if (!/^[\w-]+$/.test(code) || !/^\d{18}$/.test(nip)) {
    return NextResponse.json({ message: "Kode atau NIP tidak valid." }, { status: 400 });
  }

  const result = await run(code, nip);
  return result.ok
    ? NextResponse.json({ data: result.data })
    : NextResponse.json({ message: result.message }, { status: result.status });
}

export const changeAdmin = (code: string, nip: string, method: "POST" | "DELETE") =>
  call<{ nip: string }>(`/${seg(code)}/admins/${seg(nip)}`, method);