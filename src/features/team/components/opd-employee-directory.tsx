import Link from 'next/link';
import { Search, BookUser } from 'lucide-react';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { EmptyState } from '@/components/empty-state';
import { AssignVerifierButton } from './assign-verifier-button';
import type { OpdEmployeeResult } from '../api';

type OpdEmployeeDirectoryProps = {
  result: OpdEmployeeResult;
  query: string;
  /** Token sesi untuk penetapan Kabid langsung lewat NIP (aksi sisi klien). */
  token: string;
  /**
   * NIP petugas yang sedang masuk (dari `/me`). Barisnya sendiri tidak diberi
   * tombol Tetapkan/Cabut — admin tidak boleh mengubah peran pemeriksanya
   * sendiri dari panel. null bila `/me` gagal: tidak ada yang ditandai.
   */
  currentNip?: string | null;
};

const KABID_ROLE = 'lapor-opd-kabid';
const OPERATOR_ROLE = 'lapor-opd-operator';

/** Tautan halaman ini dengan parameter yang dipertahankan. */
function hrefWith(params: Record<string, string | number | undefined>): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== '' && value !== 1) search.set(key, String(value));
  }
  const qs = search.toString();
  return qs ? `/team?${qs}` : '/team';
}

/**
 * Pegawai OPD menurut SIMAS Hebat, untuk memilih siapa yang ditetapkan atau diajukan.
 *
 * Server Component: daftar diambil di server dengan token petugas. Pencarian
 * dan halaman lewat URL (`?q=`, `?page=`). Tombol "Tetapkan jadi Pemeriksa"
 * memanggil `POST /opd/members/{nip}/verifier` (sejak backend v0.9.23 admin OPD
 * boleh menunjuk pemeriksa langsung lewat NIP dari SIMAS, tanpa persetujuan
 * Registry). Tombol "Ajukan Operator" sengaja belum ditampilkan di sini;
 * pengajuan tetap lewat formulir "Ajukan Petugas Baru" di bawah.
 *
 * Jabatan struktural ditampilkan lebih dulu (urutan dari server) karena
 * Kabid-lah yang paling sering dicari. Jabatan hanya PENANDA, bukan syarat:
 * semua pegawai di direktori SIMAS dapat ditetapkan sebagai Kabid — server
 * hanya memeriksa OPD menurut SIMAS, bukan struktural/tidaknya.
 */
export function OpdEmployeeDirectory({ result, query, token, currentNip = null }: OpdEmployeeDirectoryProps) {
  const { data, total, currentPage, lastPage } = result;

  // Urutan tampilan:
  //   1. Pemeriksa paling atas, diurutkan nama A–Z.
  //   2. Sisanya (belum pemeriksa): jabatan struktural dulu, lalu nama A–Z.
  // Server tetap yang menentukan halaman (dan mengurutkan jabatan struktural
  // dulu), jadi urutan ini berlaku pada baris yang sedang dimuat — bukan
  // mengubah paginasi.
  const rows = [...data].sort((a, b) => {
    const aVerifier = a.officer_role === KABID_ROLE;
    const bVerifier = b.officer_role === KABID_ROLE;
    if (aVerifier !== bVerifier) return aVerifier ? -1 : 1;

    // Di antara pemeriksa, jabatan tidak menentukan — cukup nama. Untuk
    // sisanya, struktural lebih dulu.
    if (a.is_struktural !== b.is_struktural) {
      return a.is_struktural ? -1 : 1;
    }

    return (a.name ?? '').localeCompare(b.name ?? '', 'id', { sensitivity: 'base' });
  });

  return (
    <section className="mt-8 space-y-4" aria-labelledby="opd-employees-heading">
      <div>
        <h2 id="opd-employees-heading" className="flex items-center gap-2 text-2xl font-semibold">
          <BookUser className="size-5 text-primary" aria-hidden="true" />
          Pegawai Perangkat Daerah
          {total > 0 && <span className="text-sm font-normal text-muted-foreground">({total})</span>}
        </h2>
      </div>

      <form action="/team" method="get" className="flex max-w-md items-center gap-2" role="search">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
          <Input name="q" defaultValue={query} placeholder="Cari nama, NIP, atau jabatan..." aria-label="Cari pegawai" className="pl-9" maxLength={100} />
        </div>
        <Button type="submit" variant="outline">
          Cari
        </Button>
      </form>

      {data.length === 0 ? (
        query !== '' || total > 0 ? (
          <EmptyState title="Tidak ada yang cocok" description="Ubah kata kunci pencariannya." />
        ) : (
          <EmptyState title="Belum ada data SIMAS untuk perangkat daerah ini" description="Datanya sedang dilengkapi oleh admin Registry." />
        )
      ) : (
        <div className="overflow-hidden rounded-2xl border bg-card shadow-xs">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Pegawai</TableHead>
                <TableHead>Jabatan</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Tindakan</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((employee) => {
                // Jabatan tidak menentukan: semua pegawai SIMAS boleh langsung
                // ditetapkan sebagai Kabid lewat NIP. Yang sudah pemeriksa
                // mendapat tombol "Cabut Pemeriksa".
                const isOperator = employee.officer_role === OPERATOR_ROLE;
                const isVerifier = employee.officer_role === KABID_ROLE;
                const isSelf = currentNip !== null && employee.nip === currentNip;
                // Admin tidak dapat menetapkan atau mencabut dirinya sendiri.
                const canAssign = !isVerifier && (!employee.officer_role || isOperator);
                const showButton = !isSelf && (isVerifier || canAssign);

                return (
                  <TableRow key={employee.nip}>
                    <TableCell>
                      <div className="font-medium text-foreground">
                        {employee.name ?? 'Tanpa nama'}
                        {isSelf && <span className="ml-2 text-xs font-normal text-muted-foreground">(Anda)</span>}
                      </div>
                      <div className="font-mono text-xs text-muted-foreground">{employee.nip}</div>
                    </TableCell>
                    <TableCell>
                      <div className="text-sm text-foreground">{employee.jabatan ?? 'Belum tercatat'}</div>
                      {employee.unit && <div className="text-xs text-muted-foreground">{employee.unit}</div>}
                      {employee.is_struktural && (
                        <Badge variant="outline" className="mt-1">
                          Struktural
                        </Badge>
                      )}
                    </TableCell>
                    <TableCell>
                      {employee.officer_role ? (
                        // Peran Kabid ditampilkan sebagai "Pemeriksa" — istilah
                        // yang dipakai panel untuk siapa pun yang memverifikasi.
                        <Badge variant="default">{isVerifier ? 'Pemeriksa' : employee.officer_role_label}</Badge>
                      ) : employee.pending_role ? (
                        <Badge variant="secondary">Diajukan: {employee.pending_role_label}</Badge>
                      ) : (
                        <span className="text-sm text-muted-foreground">Belum petugas</span>
                      )}
                    </TableCell>
                    <TableCell className="text-right">
                      {showButton ? <AssignVerifierButton token={token} nip={employee.nip} name={employee.name} isOperator={isOperator} isVerifier={isVerifier} /> : isSelf ? <span className="text-xs text-muted-foreground"></span> : null}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      )}

      {lastPage > 1 && (
        <nav className="flex items-center justify-between text-sm" aria-label="Halaman daftar pegawai">
          <span className="text-muted-foreground">
            Halaman {currentPage} dari {lastPage}
          </span>
          <div className="flex gap-2">
            {currentPage > 1 ? (
              <Button asChild size="sm" variant="outline">
                <Link href={hrefWith({ q: query, page: currentPage - 1 })}>Sebelumnya</Link>
              </Button>
            ) : (
              <Button size="sm" variant="outline" disabled>
                Sebelumnya
              </Button>
            )}
            {currentPage < lastPage ? (
              <Button asChild size="sm" variant="outline">
                <Link href={hrefWith({ q: query, page: currentPage + 1 })}>Berikutnya</Link>
              </Button>
            ) : (
              <Button size="sm" variant="outline" disabled>
                Berikutnya
              </Button>
            )}
          </div>
        </nav>
      )}
    </section>
  );
}
