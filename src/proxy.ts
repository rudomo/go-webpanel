import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";

export default auth((req) => {
  const isLoggedIn = !!req.auth;
  const hasTokenError = req.auth?.error === "RefreshAccessTokenError";
  const { nextUrl } = req;
  const isOnLogin = nextUrl.pathname === "/login";

  // Token refresh gagal — paksa login ulang
  if (isLoggedIn && hasTokenError && !isOnLogin) {
    return NextResponse.redirect(new URL("/login", nextUrl));
  }

  // Sudah login, arahkan dari /login ke dashboard.
  if (isOnLogin && isLoggedIn && !hasTokenError) {
    return NextResponse.redirect(new URL("/dashboard", nextUrl));
  }

  // Belum login, halaman selain /login ditolak
  if (!isLoggedIn && !isOnLogin) {
    return NextResponse.redirect(new URL("/login", nextUrl));
  }

  return NextResponse.next();
});

export const config = {
  matcher: ["/((?!api|theme-preview|_next/static|_next/image|favicon.ico).*)"],
};
