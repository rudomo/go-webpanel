import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { checkGoAccess, type GoAccessResult, type GoIdentity } from "@/lib/go-access";
import {
  DENIED_DIAGNOSTIC_COOKIE,
  DENIED_IDENTITY_COOKIE,
  DENIED_IDENTITY_COOKIE_OPTIONS,
  encodeDeniedDiagnostic,
  encodeDeniedIdentity,
} from "@/lib/go-denied-identity";
import { getSpecialArea, SPECIAL_HOME, SPECIAL_ROLES_HEADER } from "@/lib/special-access";

function revokeAccess(nextUrl: URL, identity: GoIdentity | null, access?: GoAccessResult) {
  const response = NextResponse.redirect(
    new URL("/api/auth/revoke-access", nextUrl),
  );
  // Sesi dicabut route handler, tetapi identitas yang ditolak tetap dibawa
  // lewat cookie httpOnly agar modal di /login bisa menampilkannya.
  if (identity) {
    response.cookies.set(
      DENIED_IDENTITY_COOKIE,
      encodeDeniedIdentity(identity),
      DENIED_IDENTITY_COOKIE_OPTIONS,
    );
  } else {
    response.cookies.delete(DENIED_IDENTITY_COOKIE);
  }
  if (access) {
    response.cookies.set(
      DENIED_DIAGNOSTIC_COOKIE,
      encodeDeniedDiagnostic({ reason: access.reason, detail: access.detail, message: access.message, at: new Date().toISOString() }),
      DENIED_IDENTITY_COOKIE_OPTIONS,
    );
  }
  return response;
}

export default auth(async (req) => {
  const isLoggedIn = !!req.auth;
  const hasTokenError = req.auth?.error === "RefreshAccessTokenError";
  const { nextUrl } = req;
  const isOnLogin = nextUrl.pathname === "/login";

  // Token refresh gagal — paksa login ulang. Sesi memang sudah rusak, jadi
  // tidak perlu menanyakan /me dengan token yang tidak bisa dipakai.
  if (isLoggedIn && hasTokenError && !isOnLogin) {
    return NextResponse.redirect(new URL("/login", nextUrl));
  }
  
  // Sudah login, arahkan dari /login ke dashboard. Akun Superadmin/Executive
  // diteruskan lagi ke halamannya oleh gerbang di bawah.
  if (isOnLogin && isLoggedIn && !hasTokenError) {
    return NextResponse.redirect(new URL("/dashboard", nextUrl));
  }

  // Belum login, halaman selain /login ditolak
  if (!isLoggedIn && !isOnLogin) {
    return NextResponse.redirect(new URL("/login", nextUrl));
  }

  // Gerbang berjalan ulang tiap request panel (termasuk request RSC saat
  // navigasi klien). Role/jabatan bisa berubah di backend tanpa sepengetahuan
  // panel, jadi sesi yang sudah ada tidak boleh dianggap permanen.
  if (isLoggedIn && !isOnLogin && !hasTokenError) {
    const token = req.auth?.accessToken;
    if (!token) {
      return revokeAccess(nextUrl, null, { allowed: false, reason: "error", specialRoles: [], identity: null, byRole: false, canVerify: false, detail: "missing_access_token", message: "Access token sesi tidak tersedia." });
    }

    const result = await checkGoAccess(token);
    if (!result.allowed) {
      // Route handler menghapus cookie NextAuth lalu kembali ke /login dengan
      // error=AccessDenied. Sesi Keycloak sengaja tidak diakhiri.
      return revokeAccess(nextUrl, result.identity, result);
    }

    // Superadmin/Executive hanya boleh membuka halamannya sendiri. Pengguna lain
    // tidak boleh membuka halaman khusus tersebut.
    const area = getSpecialArea(nextUrl.pathname);
    if (result.specialRoles.length > 0) {
      if (!area || !result.specialRoles.includes(area)) {
        return NextResponse.redirect(new URL(SPECIAL_HOME[result.specialRoles[0]], nextUrl));
      }
      // Sidebar butuh daftar area untuk tombol pindah. Ditimpa di sini, jadi
      // tidak bisa dipalsukan klien.
      const specialHeaders = new Headers(req.headers);
      specialHeaders.set(SPECIAL_ROLES_HEADER, result.specialRoles.join(","));
      return NextResponse.next({ request: { headers: specialHeaders } });
    }
    if (area) return NextResponse.redirect(new URL("/dashboard", nextUrl));

    // Laporan Warga adalah ruang kerja OPD. Pegawai yang hanya lolos lewat
    // jabatan boleh memakai dashboard/verifikasi, tetapi tidak boleh membuka
    // daftar laporan — termasuk lewat URL yang diketik langsung.
    const isReportsPage =
      nextUrl.pathname === "/reports" ||
      nextUrl.pathname.startsWith("/reports/");
    if (isReportsPage && !result.byRole) {
      return NextResponse.redirect(new URL("/dashboard", nextUrl));
    }

    // Verifikasi khusus pegawai yang lolos KARENA jabatannya. Bila role dan
    // jabatan sama-sama cocok, reason tetap "role" — pegawai itu tidak mendapat
    // menu/akses Verifikasi. Aturan ini ikut dievaluasi tiap request.
    const isVerificationPage =
      nextUrl.pathname === "/verification" ||
      nextUrl.pathname.startsWith("/verification/");
    if (isVerificationPage && result.reason !== "jabatan") {
      return NextResponse.redirect(new URL("/dashboard", nextUrl));
    }

    // Hasil /me diteruskan ke Server Component lewat header UPSTREAM, bukan
    // header respons — jadi tidak terlihat di peramban dan tidak bisa dipalsukan
    // oleh klien karena ditimpa pada setiap request di sini.
    const requestHeaders = new Headers(req.headers);
    requestHeaders.set("x-go-panel-access-reason", result.reason);
    requestHeaders.set("x-go-panel-by-role", result.byRole ? "1" : "0");
    requestHeaders.set("x-go-panel-can-verify", result.canVerify ? "1" : "0");
    // Nama OPD diambil dari /me, bukan ditebak dari daftar laporan. Enkode agar
    // spasi dan karakter non-ASCII tidak merusak nilai header upstream.
    requestHeaders.set(
      "x-go-panel-opd",
      encodeURIComponent(result.identity?.opd ?? ""),
    );
    return NextResponse.next({ request: { headers: requestHeaders } });
  }

  return NextResponse.next();
});

export const config = {
  matcher: ["/((?!api|theme-preview|_next/static|_next/image|favicon.ico).*)"],
};
