"use client";

import { signIn } from "next-auth/react";
import { useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { Button } from "@/components/ui/button";

function LoginForm() {
  const searchParams = useSearchParams();
  const error = searchParams.get("error");

  return (
    <div className="flex min-h-screen items-center justify-center bg-background p-4">
      <div className="w-full max-w-sm space-y-8">
        {/* Logo & Judul */}
        <div className="text-center">
          <div className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-primary text-primary-foreground text-lg font-bold tracking-tight shadow-lg shadow-primary/20">
            LB
          </div>
          <h1 className="mt-5 text-2xl font-bold tracking-tight text-foreground">
            Lapor Bunda
          </h1>
          <p className="mt-1.5 text-sm text-muted-foreground">
            Panel Penanganan Laporan OPD
          </p>
        </div>

        {/* Pesan Galat */}
        {error && (
          <div className="rounded-xl border border-destructive/20 bg-destructive/5 p-3 text-center text-sm text-destructive">
            {error === "Configuration"
              ? "Terjadi kesalahan konfigurasi. Hubungi administrator."
              : "Gagal masuk. Silakan coba lagi."}
          </div>
        )}

        {/* Tombol Masuk */}
        <Button
          type="button"
          className="w-full h-11 rounded-xl text-sm font-semibold shadow-lg shadow-primary/20 hover:shadow-xl hover:shadow-primary/25 transition-shadow"
          size="lg"
          onClick={() => signIn("keycloak", { callbackUrl: "/" })}
        >
          Masuk dengan Keycloak
        </Button>

        <p className="text-center text-xs text-muted-foreground">
          Gunakan akun pegawai Pemkab Ponorogo
        </p>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense>
      <LoginForm />
    </Suspense>
  );
}
