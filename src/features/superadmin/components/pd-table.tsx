"use client";

import { useState } from "react";
import Link from "next/link";
import { Eye, MoreHorizontal, Search, UserPlus } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import type { Opd } from "../types";
import { AddAdminDialog } from "./add-admin-dialog";

const PER_PAGE = 10;
const PAGE_BUTTON = "min-h-11 rounded-xl md:min-h-9";

export function PdTable({ opds }: { opds: Opd[] }) {
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [target, setTarget] = useState<Opd | null>(null);

  // Cari berdasarkan nama atau kode.
  const needle = query.trim().toLowerCase();
  const found = opds.filter((opd) => `${opd.name} ${opd.code}`.toLowerCase().includes(needle));
  const pages = Math.max(1, Math.ceil(found.length / PER_PAGE));
  const current = Math.min(page, pages);
  const start = (current - 1) * PER_PAGE;
  const rows = found.slice(start, start + PER_PAGE);

  return (
    <Card className="gap-0 overflow-hidden rounded-2xl border py-0 shadow-none ring-0">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b p-4">
        <div className="relative w-full sm:w-72">
          <Search aria-hidden className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            type="search"
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setPage(1);
            }}
            placeholder="Cari nama atau kode..."
            aria-label="Cari perangkat daerah"
            className="h-11 rounded-xl pl-9 md:h-9"
          />
        </div>
        <p className="text-xs text-muted-foreground">{found.length} perangkat daerah</p>
      </div>
      <Table>
        <TableHeader className="bg-muted">
          <TableRow>
            <TableHead className="w-16 pl-4 text-xs font-semibold text-muted-foreground">No</TableHead>
            <TableHead className="text-xs font-semibold text-muted-foreground">Perangkat Daerah</TableHead>
            <TableHead className="w-40 text-xs font-semibold text-muted-foreground">Ada admin</TableHead>
            <TableHead className="w-20 pr-4 text-center text-xs font-semibold text-muted-foreground">Aksi</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((opd, index) => (
            <TableRow key={opd.code}>
              <TableCell className="py-3 pl-4 text-muted-foreground">{start + index + 1}</TableCell>
              <TableCell className="py-3 font-medium whitespace-normal">{opd.name.trim()}</TableCell>
              <TableCell className="py-3">
                {opd.admin_count ? (
                  <Badge className="bg-brand-accent font-semibold text-[#2b1f1e]">Ada ({opd.admin_count})</Badge>
                ) : (
                  <Badge variant="secondary" className="text-muted-foreground">Tidak ada</Badge>
                )}
              </TableCell>
              <TableCell className="py-3 pr-4 text-center">
                <DropdownMenu modal={false}>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" size="icon" className="size-11 md:size-8" aria-label={`Aksi untuk ${opd.name.trim()}`}>
                      <MoreHorizontal />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-44 rounded-xl py-1.5">
                    <DropdownMenuItem asChild className="min-h-11 md:min-h-9">
                      <Link href={`/superadmin/admins/${encodeURIComponent(opd.code)}`}>
                        <Eye />
                        Lihat
                      </Link>
                    </DropdownMenuItem>
                    <DropdownMenuItem className="min-h-11 md:min-h-9" onSelect={() => setTarget(opd)}>
                      <UserPlus />
                      Tambah Admin
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </TableCell>
            </TableRow>
          ))}
          {rows.length === 0 && (
            <TableRow>
              <TableCell colSpan={4} className="py-8 text-center text-muted-foreground">
                Tidak ada perangkat daerah yang cocok.
              </TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>
      <div className="flex flex-wrap items-center justify-between gap-3 border-t p-4">
        <p className="text-xs text-muted-foreground">Halaman {current} dari {pages}</p>
        <div className="flex gap-2">
          <Button variant="outline" className={PAGE_BUTTON} disabled={current === 1} onClick={() => setPage(current - 1)}>
            Sebelumnya
          </Button>
          <Button variant="outline" className={PAGE_BUTTON} disabled={current === pages} onClick={() => setPage(current + 1)}>
            Berikutnya
          </Button>
        </div>
      </div>
      {target && (
        <AddAdminDialog
          code={target.code}
          pdName={target.name.trim()}
          open
          onOpenChange={(open) => !open && setTarget(null)}
        />
      )}
    </Card>
  );
}