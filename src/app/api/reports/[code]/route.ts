import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { getSpecialRoles } from "@/lib/special-access";
import { checkGoAccess } from "@/lib/go-access";
import { fetchReportDetail } from "@/features/reports/api";
import type { ReportDetail } from "@/features/reports/types";

type RouteParams = {
  params: Promise<{ code: string }>;
};

// Detail laporan untuk drawer ringkasan di tabel.
//
// ⚠️ Token diambil server-side dari sesi — jangan sampai ke peramban.
// Komponen client cukup fetch ke route ini (path relatif, tanpa token).
// Karena /api di luar matcher proxy, izin Laporan Warga dicek di handler ini.
export async function GET(_request: Request, { params }: RouteParams) {
  const session = await auth();
  const token = session?.accessToken;

  if (!token) {
    return NextResponse.json({ error: "Sesi tidak valid atau telah berakhir." }, { status: 401 });
  }
  
  // Superadmin/Executive tidak punya akses data OPD.
  if (getSpecialRoles(session.user?.preferredUsername).length > 0) {
    return NextResponse.json(
      { error: { code: "report_access_denied", message: "Anda tidak memiliki akses ke Laporan Warga." } },
      { status: 403 },
    );
  }

  // Route handler ini di luar matcher proxy, jadi gerbangnya dicek di sini.
  // Pegawai yang hanya lolos lewat GO_ALLOWED_JABATAN tidak boleh mengambil
  // detail laporan lewat panggilan API langsung.
  const access = await checkGoAccess(token);
  if (!access.allowed || !access.byRole) {
    return NextResponse.json(
      {
        error: {
          code: "report_access_denied",
          message: "Anda tidak memiliki akses ke Laporan Warga.",
        },
      },
      { status: 403 },
    );
  }

  const { code } = await params;

  try {
    const report = await fetchReportDetail(token, code);
    return NextResponse.json({ data: report satisfies ReportDetail });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Gagal memuat detail laporan dari server.";
    return NextResponse.json({ error: message }, { status: 502 });
  }
}