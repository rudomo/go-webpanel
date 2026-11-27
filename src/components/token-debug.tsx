"use client";

// Hanya untuk debugging lokal. Token ini adalah kredensial penuh: jangan
// pernah mengaktifkannya di production karena siapa pun yang membuka devtools
// dapat menyalin sesi petugas.
import { useEffect } from "react";
import { useSession } from "next-auth/react";

export function TokenDebug() {
  const { data: session } = useSession();
  const token = session?.accessToken;

  useEffect(() => {
    if (process.env.NODE_ENV === "production") return;
    if (!token) return;

    console.log("[dev] accessToken", token);
  }, [token]);

  return null;
}
