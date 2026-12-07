'use client';

import { signIn } from 'next-auth/react';
import { useRouter, useSearchParams } from 'next/navigation';
import { KeyRound, LockKeyhole } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { AlertDialog, AlertDialogAction, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { LoginBackground } from '@/components/login-background';
import { ThemeToggle } from '@/components/theme-toggle';
import type { GoIdentity } from '@/lib/go-access';
import type { DeniedDiagnostic } from '@/lib/go-denied-identity';

export function LoginForm({ deniedIdentity, deniedDiagnostic, allowedRoles, allowedJabatan }: { deniedIdentity: GoIdentity | null; deniedDiagnostic?: DeniedDiagnostic | null; allowedRoles?: string; allowedJabatan?: string }) {
  const searchParams = useSearchParams();
  const router = useRouter();
  const error = searchParams.get('error');
  // signIn callback menolak akses → Auth.js mengembalikan ?error=AccessDenied.
  const accessDenied = error === 'AccessDenied';
  const hasIdentity = !!deniedIdentity && Object.values(deniedIdentity).some(Boolean);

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
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-0 bg-gradient-to-b from-background/0 via-background/0 to-background/80" />

      <div className="relative z-10 w-full max-w-sm">
        <div className="rounded-2xl border border-border/60 bg-card/70 p-8 shadow-xl shadow-foreground/5 backdrop-blur-xl">
          <div className="space-y-8">
            {/* Logo & Judul */}
            <div className="text-center">
              <div className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-primary text-primary-foreground text-lg font-bold tracking-tight shadow-lg shadow-primary/20">PA</div>
              <h1 className="mt-5 text-2xl font-bold tracking-tight text-foreground">Panel Aduan</h1>
              <p className="mt-1.5 text-sm text-muted-foreground">Panel Penanganan Laporan OPD</p>
            </div>

            {/* Pesan Galat — penolakan akses ditampilkan lewat modal di bawah */}
            {error && !accessDenied && (
              <div className="rounded-xl border border-destructive/20 bg-destructive/5 p-3 text-center text-sm text-destructive">
                {error === 'Configuration' ? 'Terjadi kesalahan konfigurasi. Hubungi administrator.' : 'Gagal masuk. Silakan coba lagi.'}
              </div>
            )}

            {/* Tombol Masuk */}
            <div className="space-y-3">
              <Button
                type="button"
                className="w-full h-11 gap-2 rounded-xl text-sm font-semibold shadow-lg shadow-primary/20 hover:shadow-xl hover:shadow-primary/25 transition-shadow"
                size="lg"
                onClick={() => signIn('keycloak', { callbackUrl: '/dashboard' })}
              >
                <KeyRound className="size-4" aria-hidden="true" />
                Masuk dengan SSO
              </Button>

              <p className="text-center text-xs text-muted-foreground">Gunakan akun pegawai Pemkab Ponorogo gooooooo</p>
            </div>
          </div>
        </div>

        {/* Info konfigurasi akses (untuk diagnosa production). */}
        <div className="mt-4 rounded-xl border border-border/60 bg-card/60 px-4 py-3 text-xs text-muted-foreground backdrop-blur">
          <p className="font-medium text-foreground">Konfigurasi akses (server)</p>
          <div className="mt-1.5 space-y-1">
            <p><span className="text-muted-foreground">GO_ALLOWED_ROLES:</span> <span className="font-mono text-foreground break-all">{allowedRoles?.trim() ? allowedRoles : '(kosong / tidak terbaca)'}</span></p>
            <p><span className="text-muted-foreground">GO_ALLOWED_JABATAN:</span> <span className="font-mono text-foreground break-all">{allowedJabatan?.trim() ? allowedJabatan : '(kosong / tidak terbaca)'}</span></p>
          </div>
        </div>
      </div>

      <AlertDialog open={accessDenied}>
        <AlertDialogContent className="rounded-3xl p-8 shadow-2xl data-[size=default]:max-w-[min(30rem,92vw)] data-[size=default]:sm:max-w-[min(30rem,92vw)]">
          {/* Ikon dan teks ditengah, mengikuti modal akses Satu Data Ponorogo. */}
          <div aria-hidden="true" className="mx-auto flex size-16 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-lg shadow-primary/30">
            <LockKeyhole className="size-8" />
          </div>
          <AlertDialogHeader className="text-center sm:group-data-[size=default]/alert-dialog-content:place-items-center sm:group-data-[size=default]/alert-dialog-content:text-center">
            <AlertDialogTitle className="text-center text-xl font-bold tracking-tight">Anda Belum Memiliki Akses</AlertDialogTitle>
            <AlertDialogDescription className="mx-auto max-w-sm text-center leading-relaxed">
              Anda berhasil login melalui SSO, namun akun Anda tidak memiliki akses terhadap aplikasi <span className="font-semibold text-foreground">GO Dashboard</span>.
              <span className="mt-3 block">Silakan hubungi administrator untuk mendapatkan akses ke GO Dashboard.</span>
            </AlertDialogDescription>
          </AlertDialogHeader>

          {/* Identitas pegawai yang gagal masuk — dikirim server lewat cookie
              httpOnly, bukan token atau data di URL. */}
          {hasIdentity && deniedIdentity && (
            <dl className="mx-auto mt-5 max-w-sm space-y-2 rounded-xl border border-border bg-muted/50 px-4 py-3 text-left text-sm">
              <div className="flex items-center justify-between gap-4">
                <dt className="shrink-0 text-muted-foreground">Nama</dt>
                <dd className="truncate font-semibold text-foreground">{deniedIdentity.nama || '—'}</dd>
              </div>
              <div className="flex items-center justify-between gap-4">
                <dt className="shrink-0 text-muted-foreground">NIP</dt>
                <dd className="truncate font-mono text-foreground">{deniedIdentity.nip || '—'}</dd>
              </div>
              <div className="flex items-center justify-between gap-4">
                <dt className="shrink-0 text-muted-foreground">OPD</dt>
                <dd className="truncate text-foreground">{deniedIdentity.opd || '—'}</dd>
              </div>
            </dl>
          )}

          {/* Diagnostik aman untuk admin (tanpa token/isi respons backend).
              Ditampilkan supaya penyebab AccessDenied bisa diketahui tanpa log server. */}
          {deniedDiagnostic && (
            <div className="mx-auto mt-4 max-w-sm rounded-xl border border-border bg-muted/30 px-4 py-3 text-left text-xs">
              <p className="font-medium text-foreground">Detail teknis (untuk admin)</p>
              <dl className="mt-2 space-y-1.5 text-muted-foreground">
                <div className="flex items-start justify-between gap-4">
                  <dt className="shrink-0">Reason</dt>
                  <dd className="font-mono text-foreground text-right">{deniedDiagnostic.reason}</dd>
                </div>
                {deniedDiagnostic.detail && (
                  <div className="flex items-start justify-between gap-4">
                    <dt className="shrink-0">Detail</dt>
                    <dd className="font-mono text-foreground text-right">{deniedDiagnostic.detail}</dd>
                  </div>
                )}
                {deniedDiagnostic.message && (
                  <div className="flex items-start justify-between gap-4">
                    <dt className="shrink-0">Pesan</dt>
                    <dd className="text-foreground text-right break-words">{deniedDiagnostic.message}</dd>
                  </div>
                )}
                <div className="flex items-start justify-between gap-4">
                  <dt className="shrink-0">Waktu</dt>
                  <dd className="font-mono text-foreground text-right">{new Date(deniedDiagnostic.at).toLocaleString('id-ID')}</dd>
                </div>
              </dl>
            </div>
          )}

          <AlertDialogFooter className="mx-0 mb-0 border-t-0 bg-transparent p-0 sm:justify-center">
            {/* Hanya aksi pengguna yang membersihkan query param. Jangan
                memakai onOpenChange — Radix bisa memanggilnya tanpa klik. */}
            <AlertDialogAction className="h-11 rounded-xl px-6 text-sm font-semibold shadow-sm transition hover:opacity-90 focus-visible:ring-2 focus-visible:ring-primary/40" onClick={() => router.replace('/login')}>
              Mengerti
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </main>
  );
}
