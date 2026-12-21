"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import type { Employee } from "../types";

export function AddAdminDialog({ code, pdName }: { code: string; pdName: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [nip, setNip] = useState("");
  const [employee, setEmployee] = useState<Employee | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const base = `/api/superadmin/opds/${encodeURIComponent(code)}`;

  function reset(next: boolean) {
    setOpen(next);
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
      <DialogTrigger asChild>
        <Button className="min-h-11">
          <Plus />
          Tambah Admin
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Tambah Admin</DialogTitle>
          <DialogDescription>Cari pegawai {pdName} berdasarkan NIP.</DialogDescription>
        </DialogHeader>
        <form onSubmit={search} className="flex gap-2">
          <Input
            value={nip}
            onChange={(event) => {
              setNip(event.target.value.replace(/\D/g, ""));
              setEmployee(null);
              setError("");
            }}
            inputMode="numeric"
            placeholder="NIP (18 angka)"
            aria-label="NIP pegawai"
            className="h-11"
          />
          <Button type="submit" variant="outline" className="min-h-11" disabled={busy}>
            Cari
          </Button>
        </form>
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        {employee && (
          <div className="space-y-1 rounded-xl border p-4 text-sm">
            <p className="font-semibold">{employee.name}</p>
            <p>{employee.jabatan ?? "-"}</p>
            <p className="text-muted-foreground">{employee.unit ?? "-"}</p>
            {employee.is_admin && <p className="text-destructive">Pegawai ini sudah menjadi admin.</p>}
            <Button className="mt-3 min-h-11 w-full" disabled={busy || employee.is_admin} onClick={() => add(employee)}>
              {busy ? "Menyimpan..." : "Tambah"}
            </Button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}