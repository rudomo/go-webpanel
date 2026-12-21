import { cookies } from "next/headers";
import NextAuth from "next-auth";
import Keycloak from "next-auth/providers/keycloak";
import { isBlocked } from "@/lib/logout-blocklist";
import { checkGoAccess } from "@/lib/go-access";
import { getSpecialRoles } from "@/lib/special-access";
import {
  DENIED_DIAGNOSTIC_COOKIE,
  DENIED_IDENTITY_COOKIE,
  DENIED_IDENTITY_COOKIE_OPTIONS,
  encodeDeniedDiagnostic,
  encodeDeniedIdentity,
} from "@/lib/go-denied-identity";

type RefreshableToken = {
  accessToken?: string;
  refreshToken?: string;
  expiresAt?: number;
  error?: string;
  [key: string]: unknown;
};

// Beberapa permintaan bisa tiba bersamaan ketika token habis. Keycloak memutar
// refresh token, jadi permintaan kedua akan ditolak sebagai "Token is not active".
const pendingRefreshes = new Map<string, Promise<RefreshableToken>>();

async function refreshAccessToken(token: RefreshableToken): Promise<RefreshableToken> {
  try {
    const url = `${process.env.AUTH_KEYCLOAK_ISSUER}/protocol/openid-connect/token`;

    const response = await fetch(url, {
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      method: "POST",
      body: new URLSearchParams({
        client_id: process.env.AUTH_KEYCLOAK_ID!,
        client_secret: process.env.AUTH_KEYCLOAK_SECRET!,
        grant_type: "refresh_token",
        refresh_token: token.refreshToken!,
      }),
    });

    const refreshed = (await response.json()) as {
      access_token?: string;
      refresh_token?: string;
      expires_in?: number;
      error?: string;
      error_description?: string;
    };

    if (!response.ok) {
      throw new Error(refreshed.error_description ?? refreshed.error ?? "Token refresh failed");
    }

    return {
      ...token,
      accessToken: refreshed.access_token,
      refreshToken: refreshed.refresh_token ?? token.refreshToken,
      expiresAt: Math.floor(Date.now() / 1000) + (refreshed.expires_in ?? 0),
      error: undefined,
    };
  } catch (error) {
    console.error("Gagal menyegarkan token:", error);
    return { ...token, error: "RefreshAccessTokenError" };
  }
}

function refreshAccessTokenOnce(token: RefreshableToken): Promise<RefreshableToken> {
  const key = token.refreshToken;
  if (!key) return refreshAccessToken(token);

  const pending = pendingRefreshes.get(key);
  if (pending) return pending;

  const next = refreshAccessToken(token).finally(() => {
    pendingRefreshes.delete(key);
  });
  pendingRefreshes.set(key, next);
  return next;
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  providers: [
    Keycloak({
      clientId: process.env.AUTH_KEYCLOAK_ID!,
      clientSecret: process.env.AUTH_KEYCLOAK_SECRET!,
      issuer: process.env.AUTH_KEYCLOAK_ISSUER!,
    }),
  ],
  session: {
    strategy: "jwt",
  },
  pages: {
    signIn: "/login",
    // Tanpa ini, signIn callback yang menolak OAuth diarahkan ke halaman error
    // bawaan /api/auth/error — modal penolakan di /login tidak akan muncul.
    error: "/login",
  },
  callbacks: {
    // Gerbang GO Dashboard: dijalankan sebelum sesi panel dibuat. Role dan
    // jabatan ditanyakan ke /me memakai access token SSO — bukan klaim token,
    // dan bukan keputusan yang dikirim ke peramban. Return false membuat
    // Auth.js kembali ke /login?error=AccessDenied tanpa cookie sesi.
    async signIn({ account, profile }) {
      const cookieStore = await cookies();

      if (!account?.access_token) {
        console.error("Login SSO ditolak: access token tidak tersedia.");
        cookieStore.delete(DENIED_IDENTITY_COOKIE);
        cookieStore.set(
          DENIED_DIAGNOSTIC_COOKIE,
          encodeDeniedDiagnostic({ reason: "error", detail: "missing_access_token", message: "Access token SSO tidak tersedia.", at: new Date().toISOString() }),
          DENIED_IDENTITY_COOKIE_OPTIONS,
        );
        return false;
      }
      
      // Superadmin/Executive tidak melewati gerbang OPD.
      if (getSpecialRoles(profile?.preferred_username ?? undefined).length > 0) {
        cookieStore.delete(DENIED_IDENTITY_COOKIE);
        cookieStore.delete(DENIED_DIAGNOSTIC_COOKIE);
        return true;
      }

      const result = await checkGoAccess(account.access_token);
      if (!result.allowed) {
        console.warn(`Akses GO Dashboard ditolak (${result.reason}).`);
        // Identitas dikirim lewat cookie httpOnly, bukan query parameter,
        // supaya NIP/nama/OPD tidak masuk riwayat atau log URL.
        if (result.identity) {
          cookieStore.set(
            DENIED_IDENTITY_COOKIE,
            encodeDeniedIdentity(result.identity),
            DENIED_IDENTITY_COOKIE_OPTIONS,
          );
        } else {
          cookieStore.delete(DENIED_IDENTITY_COOKIE);
        }
        cookieStore.set(
          DENIED_DIAGNOSTIC_COOKIE,
          encodeDeniedDiagnostic({ reason: result.reason, detail: result.detail, message: result.message, at: new Date().toISOString() }),
          DENIED_IDENTITY_COOKIE_OPTIONS,
        );
        return false;
      }

      cookieStore.delete(DENIED_IDENTITY_COOKIE);
      cookieStore.delete(DENIED_DIAGNOSTIC_COOKIE);
      return true;
    },
    async jwt({ token, account, trigger, session }) {
      // Login pertama — simpan token dari Keycloak
      if (account) {
        token.accessToken = account.access_token;
        token.refreshToken = account.refresh_token;
        token.expiresAt = account.expires_at;

        // Decode data dari access token dan id token
        try {
          const atPayload = JSON.parse(
            Buffer.from(account.access_token!.split(".")[1], "base64").toString(),
          );
          // Peran TIDAK dibaca dari token. Izin petugas ditentukan Nawasara
          // dan dibaca lewat `GET /me` (features/account/api.ts); peran
          // realm Keycloak dapat berbeda darinya tanpa ada galat.
          token.kcUserId = atPayload.sub;
          token.preferredUsername = atPayload.preferred_username; // Assume preferred_username is NIP
        } catch {
          // Klaim pelengkap; sesi tetap jalan tanpanya.
        }

        // Tangkap sid dari id token untuk back-channel logout
        if (account.id_token) {
          try {
            const idPayload = JSON.parse(
              Buffer.from(account.id_token.split(".")[1], "base64").toString(),
            );
            token.sid = idPayload.sid;
          } catch {
            // sid tidak kritis — lanjut tanpa
          }
        }

        return token;
      }

      // Cek apakah session ini diblokir oleh back-channel logout
      if (token.sid && isBlocked(token.sid)) {
        return null;
      }

      // Refresh gagal — proxy sudah mengarahkan ke /login, jangan coba lagi
      // pada setiap permintaan session berikutnya.
      if (token.error === "RefreshAccessTokenError") {
        return token;
      }

      // Pemanggilan client bisa meminta refresh paksa setelah menerima 401
      // (token tidak valid/kedaluwarsa di sisi server sebelum expiresAt lokal).
      const wantsRefresh =
        trigger === "update" &&
        (session as { refreshAccessToken?: boolean } | null | undefined)?.refreshAccessToken === true;
      if (wantsRefresh && token.refreshToken) {
        return refreshAccessTokenOnce(token);
      }

      // Token belum expired — kembalikan apa adanya
      if (Date.now() < (token.expiresAt as number) * 1000) {
        return token;
      }

      // Token expired — segarkan satu kali untuk semua permintaan bersamaan
      return refreshAccessTokenOnce(token);
    },
    async session({ session, token }) {
      session.accessToken = token.accessToken;
      session.error = token.error;
      if (session.user) {
        session.user.id = token.kcUserId ?? "";
        session.user.preferredUsername = token.preferredUsername;
      }
      return session;
    },
  },
});
