import { NextResponse } from "next/server";
import { fetchOverview } from "@/features/executive/api";
import { ApiError } from "@/lib/api";
import { auth } from "@/lib/auth";

// Dipakai pembaruan otomatis halaman Ringkasan. Cakupan data ditegakkan server
// Nawasara dari JWT pemanggil, jadi /me tidak ditanyakan lagi di sini.
//
// ⚠️ Harus memakai bentuk `auth(handler)`, bukan `await auth()`: hanya bentuk
// ini yang menyimpan token hasil penyegaran ke cookie. Tanpa itu, layar yang
// dibiarkan terbuka kehilangan sesi setelah access token habis.
export const GET = auth(async (req) => {
  const token = req.auth?.accessToken;
  if (!token || req.auth?.error) {
    return NextResponse.json({ message: "Sesi berakhir. Silakan masuk kembali." }, { status: 401 });
  }

  try {
    return NextResponse.json({ data: await fetchOverview(token) });
  } catch (error) {
    return NextResponse.json(
      { message: error instanceof Error ? error.message : "Server tidak dapat dihubungi." },
      { status: error instanceof ApiError ? error.status : 502 },
    );
  }
});
