'use client';

import { signOut } from 'next-auth/react';
import { UserX } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ThemeToggle } from '@/components/theme-toggle';

type NotOfficerNoticeProps = {
  name: string | null;
  nip: string | null;
};

/**
 * Untuk ASN yang berhasil masuk lewat SSO tetapi belum diajukan sebagai
 * petugas. Semua ASN Pemkab dapat login, jadi keadaan ini wajar, bukan galat.
 *
 * Yang ditulis adalah LANGKAH berikutnya: petugas baru ditambahkan oleh admin
 * OPD lewat "Ajukan Petugas Baru", lalu disetujui tim Diskominfo di Nawasara. Tanpa penjelasan
 * ini orangnya melihat panel yang setiap halamannya menolak, dan mengira
 * panelnya rusak.
 */
export function NotOfficerNotice({ name, nip }: NotOfficerNoticeProps) {
  return (
    <main className="relative flex min-h-screen items-center justify-center bg-background p-4">
      <div className="absolute right-4 top-4">
        <ThemeToggle />
      </div>

      <div className="w-full max-w-md rounded-2xl border border-border/60 bg-card p-8 text-center shadow-xl shadow-foreground/5">
        <div className="mx-auto flex size-12 items-center justify-center rounded-full bg-muted">
          <UserX className="size-6 text-muted-foreground" aria-hidden="true" />
        </div>

        <h1 className="mt-5 text-lg font-semibold text-foreground">Akun Anda belum terdaftar sebagai petugas</h1>

        <p className="mt-2 text-sm text-muted-foreground">
          {name ? <>Anda masuk sebagai <span className="font-medium text-foreground">{name}</span>{nip ? ` (NIP ${nip})` : ''}. </> : null}
          Panel ini hanya untuk petugas penanganan laporan warga.
        </p>

        <div className="mt-6 rounded-xl bg-muted/60 p-4 text-left text-sm text-muted-foreground">
          <p className="font-medium text-foreground">Supaya dapat memakai panel ini:</p>
          <ol className="mt-2 list-decimal space-y-1 pl-5">
            <li>Minta admin OPD Anda mengajukan Anda lewat menu Kelola Pemeriksa, tombol Ajukan Petugas Baru.</li>
            <li>Tunggu pengajuan disetujui tim Diskominfo.</li>
            <li>Muat ulang halaman ini.</li>
          </ol>
        </div>

        <Button className="mt-6 w-full" variant="outline" onClick={() => signOut({ callbackUrl: '/login' })}>
          Keluar
        </Button>

        {/* signOut hanya menghapus sesi panel; sesi SSO Keycloak tetap hidup,
            jadi "Masuk" lagi akan memakai akun yang sama. */}
        <p className="mt-3 text-xs text-muted-foreground">
          Ingin masuk dengan akun lain? Tutup semua jendela peramban terlebih dahulu.
        </p>
      </div>
    </main>
  );
}
