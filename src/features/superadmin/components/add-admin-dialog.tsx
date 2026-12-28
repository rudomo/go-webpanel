"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Search, UserPlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import type { Employee } from "../types";

type Props = {
  code: string;
  pdName: string;
  // Diisi bila dialog dibuka dari luar (menu baris); tanpa ini tombol pemicu tampil.
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
};

const ACTION = "min-h-11 rounded-xl md:min-h-9";

export function AddAdminDialog({ code, pdName, open: controlled, onOpenChange }: Props) {
  const router = useRouter();
  const [own, setOwn] = useState(false);
  const open = controlled ?? own;
  const [nip, setNip] = useState("");
  const [employee, setEmployee] = useState<Employee | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const base = `/api/superadmin/opds/${encodeURIComponent(code)}`;

  function reset(next: boolean) {
    setOwn(next);
    onOpenChange?.(next);
    setNip("");
    setEmployee(null);
    setError("");
  }

  async function send(url: string, method: string) {
    setBusy(true);
    setError("");
    try {
      const res = await fetch(url, { method });
      const body = await res.json().catch(() => null);
      if (res.ok) return body.data;
      setError(body?.message ?? "Permintaan gagal.");
    } catch {
      setError("Tidak dapat terhubung. Coba lagi.");
    } finally {
      setBusy(false);
    }
    return null;
  }

  async function search(event: React.FormEvent) {
    event.preventDefault();
    setEmployee(null);
    if (!/^\d{18}$/.test(nip)) return setError("NIP harus 18 angka.");
    setEmployee(await send(`${base}/employees/${nip}`, "GET"));
  }

  async function add(target: Employee) {
    if (!(await send(`${base}/admins/${target.nip}`, "POST"))) return;
    toast.success(`${target.name} ditambahkan sebagai admin.`);
    reset(false);
    router.refresh();
  }

  return (
    <Dialog open={open} onOpenChange={reset}>
      {controlled === undefined && (
        <DialogTrigger asChild>
          <Button className={`${ACTION} bg-brand-dark text-white hover:bg-brand-active`}>
            <UserPlus />
            Tambah Admin
          </Button>
        </DialogTrigger>
      )}
      <DialogContent className="rounded-2xl p-6 sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="text-lg font-bold">Tambah Admin</DialogTitle>
          <DialogDescription>{pdName}</DialogDescription>
        </DialogHeader>
        <form onSubmit={search} className="space-y-1.5">
          {/* <label htmlFor="admin-nip" className="text-xs font-medium text-muted-foreground">
            Cari pegawai berdasarkan NIP
          </label> */}
          <div className="flex gap-2">
            <div className="relative flex-1">
              <Search aria-hidden className="absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                id="admin-nip"
                value={nip}
                onChange={(event) => {
                  setNip(event.target.value.replace(/\D/g, ""));
                  setEmployee(null);
                  setError("");
                }}
                inputMode="numeric"
                placeholder="NIP (18 angka)"
                className="h-11 rounded-xl pl-10 md:h-10"
              />
            </div>
            <Button type="submit" variant="outline" className="min-h-11 rounded-xl md:min-h-10" disabled={busy}>
              Cari
            </Button>
          </div>
        </form>
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        {employee && (
          <div className="rounded-xl border bg-background p-4 text-sm">
            <dl className="grid gap-2.5 sm:grid-cols-2">
              {[
                ["Nama", employee.name],
                ["NIP", employee.nip],
                ["Unit kerja", employee.unit],
                ["Jabatan", employee.jabatan],
              ].map(([label, value]) => (
                <div key={label}>
                  <dt className="text-xs font-medium text-muted-foreground">{label}</dt>
                  <dd className="mt-0.5 font-medium">{value ?? "-"}</dd>
                </div>
              ))}
            </dl>
            {employee.is_admin && <p className="mt-3 text-destructive">Pegawai ini sudah menjadi admin.</p>}
          </div>
        )}
        <DialogFooter>
          <Button variant="outline" className={ACTION} onClick={() => reset(false)}>
            Batal
          </Button>
          {employee && (
            <Button
              className={`${ACTION} bg-brand-dark text-white hover:bg-brand-active`}
              disabled={busy || employee.is_admin}
              onClick={() => add(employee)}
            >
              {busy ? "Menyimpan..." : "Jadikan Admin"}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}