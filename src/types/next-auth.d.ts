import { DefaultSession, DefaultJWT } from "next-auth/jwt";

declare module "next-auth" {
  interface Session {
    accessToken?: string;
    error?: string;
    user: {
      id: string;
      roles: string[];
      /** NIP dari token Keycloak — `null` bila realm tidak memetakannya. */
      nip?: string | null;
    } & DefaultSession["user"];
  }
}

declare module "next-auth/jwt" {
  interface JWT extends DefaultJWT {
    accessToken?: string;
    refreshToken?: string;
    expiresAt?: number;
    roles?: string[];
    kcUserId?: string;
    nip?: string | null;
    sid?: string;
    error?: string;
  }
}
