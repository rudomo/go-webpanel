import NextAuth from "next-auth";
import Keycloak from "next-auth/providers/keycloak";
import { isBlocked } from "@/lib/logout-blocklist";

// Klaim yang mungkin memuat NIP, dicoba berurutan. Banyak realm menaruh NIP
// di `preferred_username`; sebagian lagi memakai atribut khusus. Nama klaimnya
// bisa dikesampingkan lewat env NIP_CLAIM (dipisah koma).
const NIP_CLAIM_PATHS = (process.env.NIP_CLAIM ?? "preferred_username,nip,employeeNumber")
  .split(",")
  .map((path) => path.trim())
  .filter(Boolean);

// NIP Indonesia terdiri atas 6–18 digit. Syarat angka saja menghindari salah
// tangkap (mis. `preferred_username` berbentuk surel).
const NIP_RE = /^\d{6,18}$/;

function pickAt(obj: unknown, path: string): unknown {
  return path
    .split(".")
    .reduce<unknown>(
      (acc, key) =>
        acc && typeof acc === "object"
          ? (acc as Record<string, unknown>)[key]
          : undefined,
      obj,
    );
}

// Keycloak dapat mengirim klaim nilai tunggal maupun larik — dua-duanya
// ditangani.
function extractNip(payload: Record<string, unknown>): string | null {
  for (const path of NIP_CLAIM_PATHS) {
    const raw = pickAt(payload, path);
    const value = Array.isArray(raw) ? raw[0] : raw;
    if (typeof value === "string") {
      const trimmed = value.trim();
      if (NIP_RE.test(trimmed)) return trimmed;
    }
  }
  return null;
}

async function refreshAccessToken(token: {
  accessToken?: string;
  refreshToken?: string;
  expiresAt?: number;
  [key: string]: unknown;
}) {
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

    const refreshed = await response.json();

    if (!response.ok) {
      throw new Error(refreshed.error_description ?? refreshed.error ?? "Token refresh failed");
    }

    if (process.env.NODE_ENV === "development") {
      console.log("🔑 [DEV] Refreshed Keycloak JWT Token (Terminal):", refreshed.access_token);
    }

    return {
      ...token,
      accessToken: refreshed.access_token,
      refreshToken: refreshed.refresh_token ?? token.refreshToken,
      expiresAt: Math.floor(Date.now() / 1000) + refreshed.expires_in,
      error: undefined,
    };
  } catch (error) {
    console.error("Gagal menyegarkan token:", error);
    return { ...token, error: "RefreshAccessTokenError" };
  }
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
  },
  callbacks: {
    async jwt({ token, account }) {
      // Login pertama — simpan token dari Keycloak
      if (account) {
        token.accessToken = account.access_token;
        token.refreshToken = account.refresh_token;
        token.expiresAt = account.expires_at;

        if (process.env.NODE_ENV === "development") {
          console.log("🔑 [DEV] Keycloak JWT Token (Terminal):", account.access_token);
        }

        // Decode data dari access token dan id token
        try {
          const atPayload = JSON.parse(
            Buffer.from(account.access_token!.split(".")[1], "base64").toString(),
          );
          token.roles = [
            ...(atPayload.realm_access?.roles ?? []),
            ...(atPayload.resource_access?.[process.env.AUTH_KEYCLOAK_ID!]
              ?.roles ?? []),
          ];
          token.kcUserId = atPayload.sub;
          token.nip = extractNip(atPayload);
        } catch {
          token.roles = [];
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

      // Token belum expired — kembalikan apa adanya
      if (Date.now() < (token.expiresAt as number) * 1000) {
        return token;
      }

      // Token expired — segarkan
      return refreshAccessToken(token);
    },
    async session({ session, token }) {
      session.accessToken = token.accessToken;
      session.error = token.error;
      if (session.user) {
        session.user.id = token.kcUserId ?? "";
        session.user.roles = token.roles ?? [];
        session.user.nip = token.nip ?? null;
      }
      return session;
    },
  },
});
