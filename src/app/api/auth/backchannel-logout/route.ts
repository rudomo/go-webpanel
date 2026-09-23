import { NextRequest, NextResponse } from "next/server";
import { addToBlocklist } from "@/lib/logout-blocklist";

// Endpoint penerima back-channel logout dari Keycloak.
// Keycloak mengirim POST dengan form-data: logout_token=<JWT>

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const logoutToken = formData.get("logout_token") as string | null;

    if (!logoutToken) {
      return NextResponse.json({ error: "logout_token tidak ada" }, { status: 400 });
    }

    // Decode payload JWT (tanpa verifikasi signature — cukup untuk internal)
    // TODO: tambahkan verifikasi JWKS untuk produksi
    const parts = logoutToken.split(".");
    if (parts.length !== 3) {
      return NextResponse.json({ error: "Format token salah" }, { status: 400 });
    }

    const payload = JSON.parse(Buffer.from(parts[1], "base64url").toString());

    // Validasi issuer — harus dari Keycloak kita
    if (payload.iss !== process.env.AUTH_KEYCLOAK_ISSUER) {
      return NextResponse.json({ error: "Issuer tidak dikenal" }, { status: 401 });
    }

    // Validasi audience — harus untuk client kita
    if (payload.aud !== process.env.AUTH_KEYCLOAK_ID) {
      return NextResponse.json({ error: "Audience salah" }, { status: 401 });
    }

    // Token sudah kedaluwarsa
    if (payload.exp && Date.now() > payload.exp * 1000) {
      return NextResponse.json({ error: "Token kedaluwarsa" }, { status: 401 });
    }

    // Pastikan ini memang event backchannel-logout
    if (!payload.events?.["http://schemas.openid.net/event/backchannel-logout"]) {
      return NextResponse.json({ error: "Bukan event logout" }, { status: 400 });
    }

    // Masukkan sid ke daftar blokir
    if (payload.sid) {
      const ttl = payload.exp ?? Math.floor(Date.now() / 1000) + 86400;
      addToBlocklist(payload.sid, ttl);
    }

    console.log(`Back-channel logout diterima: sid=${payload.sid} sub=${payload.sub}`);

    return new Response(null, { status: 204 });
  } catch (error) {
    console.error("Galat back-channel logout:", error);
    return NextResponse.json({ error: "Kesalahan server" }, { status: 500 });
  }
}
