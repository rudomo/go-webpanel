"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { UserPlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { formatDateTime } from "@/lib/format";
import { submitMemberRequest, type MemberRequest } from "../api";

type MemberRequestSectionProps = {
  token: string;
  requests: MemberRequest[];
  roles: Record<string, string>;
  /** Diisi dari tombol "Ajukan" di daftar pegawai (`?ajukan=`). */
  initialNip?: string;
  /** Saran peran dari daftar pegawai (`?peran=`); diabaikan bila tak ada di `roles`. */
  initialRole?: string;
};

const STATUS: Record<MemberRequest["status"], { label: string; variant: "secondary" | "default" | "destructive" }> = {
  pending: { label: "Menunggu persetujuan", variant: "secondary" },
  approved: { label: "Disetujui", variant: "default" },
  rejected: { label: "Ditolak", variant: "destructive" },
};

/**
 * Ajukan petugas baru — disetujui admin Registry Nawasara, bukan di sini.
 *
 * Admin OPD cukup mengisi NIP; nama diambil server dari Akun Kisara supaya
 * penyetuju melihat siapa orangnya. Setelah disetujui, pegawai tertaut ke OPD
 * ini dan mendapat perannya sekaligus.
 */
export function MemberRequestSection({ token, requests, roles, initialNip = "", initialRole }: MemberRequestSectionProps) {
  const router = useRouter();
  const roleEntries = Object.entries(roles);
  const [nip, setNip] = useState(initialNip);
  const [role, setRole] = useState(
    initialRole && Object.hasOwn(roles, initialRole) ? initialRole : (roleEntries[0]?.[0] ?? ""),
  );
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);

  const nipDigits = nip.replace(/\D/g, "");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (nipDigits.length !== 18) {
      toast.error("NIP harus 18 digit.");
      return;
    }

    try {
      setSaving(true);
      await submitMemberRequest(token, { nip: nipDigits, role, note: note.trim() || undefined });
      toast.success("Pengajuan terkirim. Admin Registry akan memeriksanya.");
      setNip("");
      setNote("");
      router.refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Pengajuan gagal dikirim.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <section id="ajukan-petugas" className="mt-8 scroll-mt-6 space-y-4">
      <div>
        <h2 className="flex items-center gap-2 text-base font-semibold">
          <UserPlus className="size-5 text-primary" aria-hidden="true" />
          Ajukan Petugas Baru
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Pegawai yang belum tercantum di daftar di atas dapat diajukan di sini. Admin Registry Nawasara
          memeriksa pengajuan, lalu menautkan pegawai ke perangkat daerah Anda beserta perannya.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="rounded-2xl border bg-card p-6 shadow-xs grid gap-4 md:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="req-nip">NIP</Label>
          <Input
            id="req-nip"
            inputMode="numeric"
            value={nip}
            onChange={(e) => setNip(e.target.value)}
            placeholder="18 digit NIP"
            maxLength={24}
            // Datang dari tombol Ajukan: arahkan langsung ke formulir.
            autoFocus={initialNip !== ""}
          />
          <p className="text-xs text-muted-foreground">Pegawai harus sudah pernah masuk ke Akun Kisara.</p>
        </div>

        <div className="space-y-2">
          <Label htmlFor="req-role">Peran</Label>
          <Select value={role} onValueChange={setRole}>
            <SelectTrigger id="req-role" className="w-full">
              <SelectValue placeholder="Pilih peran" />
            </SelectTrigger>
            <SelectContent>
              {roleEntries.map(([value, label]) => (
                <SelectItem key={value} value={value}>
                  {label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2 md:col-span-2">
          <Label htmlFor="req-note">Catatan untuk penyetuju (opsional)</Label>
          <Textarea
            id="req-note"
            value={note}
            maxLength={500}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Mis. staf baru Bidang Jalan, mutasi dari Kecamatan Babadan."
            className="rounded-xl min-h-[70px]"
          />
        </div>

        <div className="md:col-span-2 flex justify-end">
          <Button type="submit" disabled={saving || nipDigits.length !== 18 || !role} className="cursor-pointer">
            {saving ? "Mengirim…" : "Kirim Pengajuan"}
          </Button>
        </div>
      </form>

      {requests.length > 0 && (
        <div className="rounded-2xl border bg-card shadow-xs divide-y">
          {requests.map((r) => (
            <div key={r.id} className="flex flex-col gap-1 p-4 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <p className="text-sm font-medium text-foreground">{r.name ?? "Tanpa nama"}</p>
                <p className="font-mono text-xs text-muted-foreground">{r.nip}</p>
                <p className="text-xs text-muted-foreground">
                  {r.role_label}
                  {r.created_at ? ` · diajukan ${formatDateTime(r.created_at)}` : ""}
                </p>
                {r.status === "rejected" && r.decision_note && (
                  <p className="mt-1 text-xs text-destructive">Alasan ditolak: {r.decision_note}</p>
                )}
              </div>
              <Badge variant={STATUS[r.status].variant} className="self-start">
                {STATUS[r.status].label}
              </Badge>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
