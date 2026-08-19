"use client";

import { SessionProvider as NextAuthSessionProvider, useSession } from "next-auth/react";
import { useEffect } from "react";

function DebugToken() {
  const { data: session } = useSession();
  useEffect(() => {
    if (process.env.NODE_ENV === "development" && session?.accessToken) {
      console.log("🔑 [DEV] Keycloak JWT Token (Browser):", session.accessToken);
    }
  }, [session]);
  return null;
}

export function SessionProvider({ children }: { children: React.ReactNode }) {
  return (
    <NextAuthSessionProvider>
      {process.env.NODE_ENV === "development" && <DebugToken />}
      {children}
    </NextAuthSessionProvider>
  );
}
