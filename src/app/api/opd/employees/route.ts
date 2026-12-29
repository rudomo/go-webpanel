import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { checkGoAccess } from "@/lib/go-access";
import { ApiError, registryApi } from "@/lib/api";
import { matchesJabatan, parseJabatanList } from "@/lib/jabatan";

/**
 * Calon pemeriksa laporan: rekan satu OPD yang jabatannya cocok dengan
 * `GO_ALLOWED_JABATAN`.
 *
 * ⚠️ **Kenapa lewat route handler, bukan langsung dari peramban.**
 * Daftar jabatan ada di environment server — `GO_ALLOWED_JABATAN` tidak boleh
 * (dan tidak bisa) dibaca komponen client. Di sini token sesi diambil dari
 * cookie, lalu diteruskan ke Registry tanpa pernah menyentuh peramban.
 *
 * Sumbernya `GET /api/v1/staff/registry/opd/employees` — direktori SIMAS,
 * hanya rekan satu OPD pemanggil. Server Registry yang membatasi OPD-nya,
 * jadi panel tidak perlu mengirim ID OPD.
 *
 * Endpoint itu mengirim 25 baris per halaman dan belum menyaring jabatan.
 * Karena itu halaman berikutnya ikut dipindai sampai ada hasil atau batas
 * aman tercapai — kalau tidak, halaman pertama yang kebetulan hanya berisi
 * staf pelaksana akan tampil sebagai "tidak ada Kabid", padahal ada.
 */

const MAX_SCAN_PAGES = 5;
const MAX_RESULTS = 10;

type RegistryEmployee = {
  nip: string;
  name: string;
  jabatan: string | null;
  jenis_jabatan: string | null;
  is_struktural: boolean;
  unit: string | null;
  synced_at: string | null;
};

type RegistryEmployeesResponse = {
  data?: RegistryEmployee[];
  meta?: {
    opd?: string | null;
    current_page?: number;
    last_page?: number;
    total?: number;
    reason?: string;
  };
};

type RegistryMeResponse = {
  data?: { nip?: unknown } | null;
};

export type OpdEmployeeListReason =
  | "not_linked_to_opd"
  | "jabatan_not_configured"
  | "no_match";

function backendMessage(error: unknown): string {
  if (error instanceof ApiError) {
    const body = error.body;
    if (body && typeof body === "object" && "error" in body) {
      const nested = (body as { error?: { message?: unknown } }).error;
      if (
        nested &&
        typeof nested.message === "string" &&
        nested.message.trim()
      ) {
        return nested.message.trim();
      }
    }
    return error.message;
  }
  return error instanceof Error
    ? error.message
    : "Daftar pegawai tidak dapat dimuat.";
}

export async function GET(request: Request) {
  const session = await auth();
  const token = session?.accessToken;

  if (!token) {
    return NextResponse.json(
      { message: "Sesi tidak valid atau telah berakhir." },
      { status: 401 },
    );
  }

  // Superadmin/Executive tidak punya akses data OPD. Gagal memeriksa /me
  // juga ditolak.
  const access = await checkGoAccess(token);
  if (!access.allowed || access.specialRoles.length > 0) {
    return NextResponse.json(
      { message: "Anda tidak memiliki akses ke data OPD." },
      { status: 403 },
    );
  }

  const allowedJabatan = parseJabatanList(process.env.GO_ALLOWED_JABATAN);

  // Tanpa daftar jabatan tidak ada yang boleh dipilih. Menampilkan semua
  // pegawai di sini akan menghapus batasan yang justru diminta, dan server
  // tetap menolak sebagian besar dari mereka saat diserahkan.
  if (allowedJabatan.length === 0) {
    console.error(
      "Daftar calon pemeriksa kosong: GO_ALLOWED_JABATAN belum diisi.",
    );
    return NextResponse.json({
      data: [],
      meta: { reason: "jabatan_not_configured" satisfies OpdEmployeeListReason },
    });
  }

  const url = new URL(request.url);
  const q = (url.searchParams.get("q") ?? "").trim();
  const requestedPage = Number(url.searchParams.get("page") ?? 1);
  const startPage =
    Number.isFinite(requestedPage) && requestedPage >= 1
      ? Math.floor(requestedPage)
      : 1;

  // NIP pemanggil dipakai untuk membuang diri sendiri: server menolak
  // verifikasi mandiri. Kegagalan mengambil identitas tidak boleh
  // menggagalkan daftar — paling buruk nama sendiri ikut tampil.
  let selfNip = "";
  try {
    const me = await registryApi.get<RegistryMeResponse>("/me", {
      token,
      cache: "no-store",
    });
    if (typeof me?.data?.nip === "string") selfNip = me.data.nip.trim();
  } catch {
    // Diabaikan dengan sengaja.
  }

  const collected: RegistryEmployee[] = [];
  let currentPage = startPage;
  let lastPage = startPage;
  let total: number | undefined;
  let opdName: string | null | undefined;
  let reason: OpdEmployeeListReason | undefined;

  try {
    for (let i = 0; i < MAX_SCAN_PAGES; i++) {
      const page = startPage + i;
      const params = new URLSearchParams({ page: String(page) });
      if (q) params.set("q", q);

      const res = await registryApi.get<RegistryEmployeesResponse>(
        `/opd/employees?${params.toString()}`,
        { token, cache: "no-store" },
      );

      // Registry menjawab alasan ini hanya saat pemanggil belum punya
      // keanggotaan OPD. Tidak ada halaman berikutnya untuk dipindai.
      if (res.meta?.reason === "not_linked_to_opd") {
        return NextResponse.json({
          data: [],
          meta: {
            reason: "not_linked_to_opd" satisfies OpdEmployeeListReason,
          },
        });
      }

      currentPage = res.meta?.current_page ?? page;
      lastPage = res.meta?.last_page ?? page;
      total = res.meta?.total ?? total;
      opdName = res.meta?.opd ?? opdName;

      for (const employee of res.data ?? []) {
        if (selfNip && employee.nip === selfNip) continue;
        if (!matchesJabatan(employee.jabatan, allowedJabatan)) continue;
        collected.push(employee);
        if (collected.length >= MAX_RESULTS) break;
      }

      if (collected.length >= MAX_RESULTS) break;
      if (page >= lastPage) break;
    }
  } catch (error) {
    return NextResponse.json(
      { message: backendMessage(error) },
      {
        status:
          error instanceof ApiError && (error.status === 401 || error.status === 403)
            ? error.status
            : 502,
      },
    );
  }

  if (collected.length === 0) reason = "no_match";

  return NextResponse.json({
    data: collected.slice(0, MAX_RESULTS),
    meta: {
      opd: opdName ?? null,
      current_page: currentPage,
      last_page: lastPage,
      total,
      reason,
    },
  });
}
