"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Search } from "lucide-react";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import type { AdminRow } from "../types";

type Props = { code: string; admins: AdminRow[]; action: React.ReactNode };

export function AdminTable({ code, admins, action }: Props) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [busyNip, setBusyNip] = useState("");
  const needle = query.trim().toLowerCase();
  const rows = admins.filter((a) => `${a.name} ${a.nip} ${a.jabatan ?? ""}`.toLowerCase().includes(needle));

  async function remove(admin: AdminRow) {
    setBusyNip(admin.nip);
    try {
      const res = await fetch(`/api/superadmin/opds/${encodeURIComponent(code)}/admins/${admin.nip}`, { method: "DELETE" });
      const body = await res.json().catch(() => null);
      if (!res.ok) return toast.error(body?.message ?? "Gagal menghapus admin.");
      toast.success(`${admin.name} dihapus dari admin.`);
      router.refresh();
    } catch {
      toast.error("Tidak dapat terhubung. Coba lagi.");
    } finally {
      setBusyNip("");
    }
  }

  return (
    <Card className="gap-0 overflow-hidden rounded-2xl border py-0 shadow-none ring-0">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b p-4">
        <div className="relative w-full sm:w-72">
          <Search aria-hidden className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Cari nama, NIP atau jabatan..."
            aria-label="Cari admin"
            className="h-11 rounded-xl pl-9 md:h-9"
          />
        </div>
        {action}
      </div>
      <Table>
        <TableHeader className="bg-muted">
          <TableRow>
            {["No", "Nama", "NIP", "Unit kerja", "Jabatan", "Aksi"].map((head) => (
              <TableHead key={head} className="text-xs font-semibold text-muted-foreground first:pl-4 last:pr-4">{head}</TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((admin, index) => (
            <TableRow key={admin.nip}>
              <TableCell className="py-3 pl-4 text-muted-foreground">{index + 1}</TableCell>
              <TableCell className="font-medium">{admin.name}</TableCell>
              <TableCell>{admin.nip}</TableCell>
              <TableCell>{admin.unit ?? "-"}</TableCell>
              <TableCell>{admin.jabatan ?? "-"}</TableCell>
              <TableCell>
                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <Button variant="outline" className="min-h-11 rounded-lg border-red-200 text-xs text-brand-dark hover:bg-brand-dark/10 hover:text-brand-dark md:min-h-8 dark:border-red-900 dark:text-red-300" disabled={busyNip === admin.nip}>
                      Hapus
                    </Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>Hapus admin?</AlertDialogTitle>
                      <AlertDialogDescription>
                        {admin.name} tidak lagi menjadi admin perangkat daerah ini.
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>Batal</AlertDialogCancel>
                      <AlertDialogAction onClick={() => remove(admin)}>Hapus</AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              </TableCell>
            </TableRow>
          ))}
          {rows.length === 0 && (
            <TableRow>
              <TableCell colSpan={6} className="py-8 text-center text-muted-foreground">
                {admins.length === 0 ? "Belum ada admin." : "Admin tidak ditemukan."}
              </TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>
    </Card>
  );
}