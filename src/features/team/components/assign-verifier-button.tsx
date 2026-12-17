"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { toast } from "sonner";
import { Loader2, ShieldCheck, ShieldOff } from "lucide-react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { withTokenRefresh } from "@/lib/client-session";
import { assignVerifier, revokeVerifier } from "../api";

type AssignVerifierButtonProps = {
  token: string;
  nip: string;
  name: string | null;
  /**
   * true bila pegawai sudah memegang peran operator OPD — penetapan Kabid
   * menambah peran pemeriksa, bukan menggantinya.
   */
  isOperator?: boolean;
  /**
   * true bila pegawai sudah pemeriksa: tombol berubah menjadi "Cabut Pemeriksa"
   * dan memanggil DELETE /opd/members/{nip}/verifier.
   */
  isVerifier?: boolean;
};

/**
 * Tetapkan pegawai SIMAS sebagai Kabid pemeriksa lewat NIP, atau cabut perannya.
 *
 * Sejak backend v0.9.23 admin OPD dapat menunjuk pemeriksa langsung lewat NIP
 * 18 digit: akun Nawasara dibuat dari Keycloak bila belum ada, ditautkan ke
 * OPD pemanggil, lalu diberi peran `lapor-opd-kabid` — tanpa persetujuan
 * Registry. Yang menjaga: SIMAS menentukan OPD pegawai, jadi NIP pegawai dinas
 * lain ditolak server (404), dan pegawai yang masih tertaut ke OPD lain
 * ditolak 409.
 *
 * Pencabutan memakai NIP yang sama. Server menolak mencabut pemeriksa terakhir
 * OPD (422) dan menonaktifkan keanggotaan OPD bila peran pemeriksa satu-satunya
 * alasan pegawai tertaut.
 *
 * Pesan galat server ditampilkan apa adanya — mis. "Pegawai ini belum punya
 * Akun Kisara aktif…" — karena panel tidak dapat memeriksanya sendiri.
 */
export function AssignVerifierButton({ token, nip, name, isOperator, isVerifier = false }: AssignVerifierButtonProps) {
  const router = useRouter();
  const { data: session, update } = useSession();
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  const label = name ?? "Pegawai";

  // Segarkan access token lewat NextAuth saat server menjawab 401, lalu
  // ulangi permintaan sekali (withTokenRefresh).
  const refreshToken = async (): Promise<string | null> => {
    const newSession = await update({ refreshAccessToken: true });
    if (newSession?.error === "RefreshAccessTokenError") return null;
    return newSession?.accessToken ?? null;
  };

  const handleConfirm = async () => {
    setSaving(true);
    try {
      const activeToken = session?.accessToken ?? token;

      if (isVerifier) {
        const res = await withTokenRefresh(activeToken, refreshToken, (t) => revokeVerifier(t, nip));
        toast.success(
          res?.data?.membership_deactivated
            ? `${label} bukan lagi pemeriksa. Keanggotaan perangkat daerahnya ikut dinonaktifkan.`
            : `${label} bukan lagi pemeriksa.`,
        );
      } else {
        const res = await withTokenRefresh(activeToken, refreshToken, (t) => assignVerifier(t, nip));
        const provisioned = res?.data?.provisioned;

        toast.success(
          provisioned
            ? `${label} kini pemeriksa. Akun Nawasara dibuat dan ditautkan ke perangkat daerah ini.`
            : `${label} kini dapat memeriksa laporan.`,
        );
      }

      setOpen(false);
      // Muat ulang dari server, bukan menyunting keadaan lokal: peran yang
      // gagal tersimpan tetapi terlanjur berubah di layar adalah kebohongan.
      router.refresh();
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : isVerifier
            ? "Peran pemeriksa gagal dicabut."
            : "Pegawai gagal ditetapkan sebagai pemeriksa.",
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <AlertDialog open={open} onOpenChange={(next) => !saving && setOpen(next)}>
      <AlertDialogTrigger asChild>
        <Button
          type="button"
          size="sm"
          variant="outline"
          className={
            isVerifier
              ? "min-h-11 gap-1.5 text-xs font-bold text-destructive cursor-pointer"
              : "min-h-11 gap-1.5 text-xs font-bold cursor-pointer"
          }
        >
          {isVerifier ? (
            <ShieldOff className="size-4" aria-hidden="true" />
          ) : (
            <ShieldCheck className="size-4" aria-hidden="true" />
          )}
          {isVerifier ? "Cabut Pemeriksa" : "Tetapkan jadi Pemeriksa"}
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          {isVerifier ? (
            <>
              <AlertDialogTitle>Cabut peran pemeriksa {label}?</AlertDialogTitle>
              <AlertDialogDescription>
                Ia tidak lagi dapat memverifikasi laporan. Bila peran pemeriksa adalah satu-satunya
                alasannya tertaut ke perangkat daerah ini, keanggotaannya dinonaktifkan dan ia keluar
                dari daftar petugas. Pemeriksa terakhir perangkat daerah tidak dapat dicabut.
              </AlertDialogDescription>
            </>
          ) : (
            <>
              <AlertDialogTitle>Tetapkan {label} sebagai Pemeriksa?</AlertDialogTitle>
              <AlertDialogDescription>
                {isOperator
                  ? "Peran pemeriksa ditambahkan di samping peran operator yang sudah dipegang. "
                  : "Pegawai akan ditautkan ke perangkat daerah ini. "}
                Bila belum punya Akun Nawasara, akun dibuat dari direktori Keycloak. Ia langsung dapat
                memverifikasi laporan tanpa menunggu persetujuan admin Registry, dan penetapan ini dapat
                dicabut kembali di halaman ini. Jabatan struktural tidak disyaratkan.
              </AlertDialogDescription>
            </>
          )}
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={saving} className="min-h-11 cursor-pointer">
            Batal
          </AlertDialogCancel>
          <AlertDialogAction
            disabled={saving}
            onClick={(e) => {
              // Jangan tutup dialog sebelum permintaan selesai — hasilnya
              // menentukan pesan yang ditampilkan.
              e.preventDefault();
              void handleConfirm();
            }}
            className={
              isVerifier
                ? "min-h-11 cursor-pointer gap-2 bg-destructive text-white hover:bg-destructive/90"
                : "min-h-11 cursor-pointer gap-2"
            }
          >
            {saving && <Loader2 className="size-4 animate-spin" aria-hidden="true" />}
            {saving ? "Menyimpan…" : isVerifier ? "Cabut" : "Tetapkan"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
