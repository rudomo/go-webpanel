"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ShieldCheck, Loader2 } from "lucide-react";
import { toast } from "sonner";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { assignVerifier, revokeVerifier, type OpdMember } from "../api";

type MemberTableProps = {
  members: OpdMember[];
  token: string;
  /** Id petugas yang sedang masuk — barisnya sendiri ditandai. */
  currentUserId?: number;
};

export function MemberTable({
  members,
  token,
  currentUserId,
}: MemberTableProps) {
  const router = useRouter();
  const [pendingId, setPendingId] = useState<number | null>(null);

  // Berapa pemeriksa yang tersisa. Dipakai menjelaskan MENGAPA tombol cabut
  // mati pada pemeriksa terakhir — server menolaknya, dan warga panel berhak
  // tahu sebabnya sebelum menekan, bukan sesudah.
  const verifierCount = members.filter((m) => m.is_verifier).length;

  const handleToggle = async (member: OpdMember) => {
    setPendingId(member.id);

    try {
      if (member.is_verifier) {
        await revokeVerifier(token, member.id);
        toast.success(`${member.name} bukan lagi pemeriksa.`);
      } else {
        await assignVerifier(token, member.id);
        toast.success(`${member.name} kini dapat memeriksa laporan.`);
      }

      // Muat ulang dari server, bukan menyunting keadaan lokal: peran yang
      // gagal tersimpan tetapi terlanjur berubah di layar adalah kebohongan
      // yang baru ketahuan saat halaman dibuka lagi.
      router.refresh();
    } catch (error) {
      // Pesan server ditampilkan apa adanya — ia sudah menjelaskan hal yang
      // panel tidak tahu, misalnya penolakan mencabut pemeriksa terakhir.
      toast.error(
        error instanceof Error ? error.message : "Perubahan gagal disimpan.",
      );
    } finally {
      setPendingId(null);
    }
  };

  return (
    <div className="overflow-hidden rounded-2xl border bg-card shadow-xs">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Nama</TableHead>
            <TableHead>Email</TableHead>
            <TableHead>Peran</TableHead>
            <TableHead className="text-right">Tindakan</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {members.map((member) => {
            const isSelf = member.id === currentUserId;
            const isLastVerifier = member.is_verifier && verifierCount <= 1;
            const busy = pendingId === member.id;

            return (
              <TableRow key={member.id}>
                <TableCell className="font-medium">
                  {member.name}
                  {isSelf && (
                    <span className="ml-2 text-xs text-muted-foreground">
                      (Anda)
                    </span>
                  )}
                </TableCell>
                <TableCell className="text-muted-foreground">
                  {member.email}
                </TableCell>
                <TableCell>
                  {member.is_verifier ? (
                    // Lencana berlabel teks, bukan hanya warna — status yang
                    // hanya dibedakan warna tidak terbaca sebagian orang.
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-2.5 py-1 text-xs font-semibold text-primary">
                      <ShieldCheck className="size-3.5" aria-hidden="true" />
                      Pemeriksa
                    </span>
                  ) : (
                    <span className="text-xs text-muted-foreground">
                      Petugas
                    </span>
                  )}
                </TableCell>
                <TableCell className="text-right">
                  <button
                    type="button"
                    onClick={() => handleToggle(member)}
                    disabled={busy || isLastVerifier}
                    title={
                      isLastVerifier
                        ? "Tidak dapat mencabut satu-satunya pemeriksa di perangkat daerah ini."
                        : undefined
                    }
                    className="inline-flex min-h-11 items-center gap-2 rounded-lg px-3 py-2 text-xs font-bold ring-1 ring-border hover:bg-muted disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {busy && (
                      <Loader2
                        className="size-3.5 animate-spin"
                        aria-hidden="true"
                      />
                    )}
                    {member.is_verifier ? "Cabut" : "Jadikan Pemeriksa"}
                  </button>
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </div>
  );
}
