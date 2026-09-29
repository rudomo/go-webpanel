import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { fetchReportDetail } from "@/features/reports/api";
import type { ReportDetail } from "@/features/reports/types";

type RouteParams = {
  params: Promise<{ code: string }>;
};

// Detail laporan untuk drawer ringkasan di tabel.
//
// ⚠️ Token diambil server-side dari sesi — jangan sampai ke peramban.
// Komponen client cukup fetch ke route ini (path relatif, tanpa token).
export async function GET(_request: Request, { params }: RouteParams) {
  const session = await auth();
  const token = session?.accessToken;

  if (!token) {
    return NextResponse.json({ error: "Sesi tidak valid atau telah berakhir." }, { status: 401 });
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