"use client";

import { signIn } from "next-auth/react";
import { useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { KeyRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { LoginBackground } from "@/components/login-background";
import { ThemeToggle } from "@/components/theme-toggle";

function LoginForm() {
  const searchParams = useSearchParams();
  const error = searchParams.get("error");

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-background p-4">
      {/* Latar aurora Three.js — di belakang semua elemen. */}
      <LoginBackground />

      {/* Tombol ganti terang/gelap — pojok kanan atas, identik dengan panel. */}
      <div className="absolute right-4 top-4 z-20">
        <ThemeToggle />
      </div>

      {/* Gradien lembut dari latar ke card, agar tepi card tidak nanggung.
          Dekorasi murni; token warna supaya ikut mode terang/gelap. */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-0 bg-gradient-to-b from-background/0 via-background/0 to-background/80"
      />

      <div className="relative z-10 w-full max-w-sm">
        <div className="rounded-2xl border border-border/60 bg-card/70 p-8 shadow-xl shadow-foreground/5 backdrop-blur-xl">
          <div className="space-y-8">
            {/* Logo & Judul */}
            <div className="text-center">
              <div className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-primary text-primary-foreground text-lg font-bold tracking-tight shadow-lg shadow-primary/20">
                PA
              </div>
              <h1 className="mt-5 text-2xl font-bold tracking-tight text-foreground">
                Panel Aduan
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
            <div className="space-y-3">
              <Button
                type="button"
                className="w-full h-11 gap-2 rounded-xl text-sm font-semibold shadow-lg shadow-primary/20 hover:shadow-xl hover:shadow-primary/25 transition-shadow"
                size="lg"
                onClick={() => signIn("keycloak", { callbackUrl: "/dashboard" })}
              >
                <KeyRound className="size-4" aria-hidden="true" />
                Masuk dengan SSO
              </Button>

              <p className="text-center text-xs text-muted-foreground">
                Gunakan akun pegawai Pemkab Ponorogo
              </p>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}

export default function LoginPage() {
  return (
    <Suspense>
      <LoginForm />
    </Suspense>
  );
}
