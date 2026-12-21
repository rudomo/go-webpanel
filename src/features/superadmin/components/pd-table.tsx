"use client";

import { useState } from "react";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import type { Opd } from "../types";

export function PdTable({ opds }: { opds: Opd[] }) {
  const [query, setQuery] = useState("");
  const rows = opds.filter((opd) => opd.name.toLowerCase().includes(query.trim().toLowerCase()));

  return (
    <Card className="gap-4 p-4">
      <Input
        type="search"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        placeholder="Cari perangkat daerah..."
        aria-label="Cari perangkat daerah"
        className="h-11 sm:max-w-sm"
      />
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="w-12">No</TableHead>
            <TableHead>Perangkat Daerah</TableHead>
            <TableHead>Ada admin</TableHead>
            <TableHead>Aksi</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((opd, index) => (
            <TableRow key={opd.code}>
              <TableCell>{index + 1}</TableCell>
              <TableCell className="whitespace-normal">{opd.name.trim()}</TableCell>
              <TableCell>
                <Badge variant={opd.admin_count ? "default" : "outline"}>
                  {opd.admin_count ? `Ya (${opd.admin_count})` : "Belum"}
                </Badge>
              </TableCell>
              <TableCell>
                <Button asChild variant="outline" className="min-h-11">
                  <Link href={`/superadmin/admins/${encodeURIComponent(opd.code)}`}>Kelola</Link>
                </Button>
              </TableCell>
            </TableRow>
          ))}
          {rows.length === 0 && (
            <TableRow>
              <TableCell colSpan={4} className="py-8 text-center text-muted-foreground">
                Perangkat daerah tidak ditemukan.
              </TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>
    </Card>
  );
}