import Link from "next/link";
import { Search, UserPlus, BookUser } from "lucide-react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { EmptyState } from "@/components/empty-state";
import type { OpdEmployeeResult } from "../api";

type OpdEmployeeDirectoryProps = {
  result: OpdEmployeeResult;
  query: string;
  /** false bila formulir pengajuan tidak tampil (gagal dimuat): tombol Ajukan disembunyikan. */
  canPropose: boolean;
};

const KABID_ROLE = "lapor-opd-kabid";
const OPERATOR_ROLE = "lapor-opd-operator";

/** Tautan halaman ini dengan parameter yang dipertahankan. */
function hrefWith(params: Record<string, string | number | undefined>): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== "" && value !== 1) search.set(key, String(value));
  }
  const qs = search.toString();
  return qs ? `/team?${qs}` : "/team";
}

/**
 * Pegawai OPD menurut SIMAS Hebat, untuk memilih siapa yang diajukan.
 *
 * Server Component: daftar diambil di server dengan token petugas, jadi token
 * tidak ikut ke peramban. Pencarian dan halaman lewat URL (`?q=`, `?page=`),
 * dan tombol "Ajukan" mengisi formulir pengajuan di bawahnya lewat
 * `?propose=<nip>&role=<peran>`.
 *
 * Jabatan struktural ditampilkan lebih dulu (urutan dari server) karena
 * Kabid-lah yang paling sering dicari. Jabatan hanya bantuan memilih: yang
 * memutuskan tetap admin Registry saat menyetujui.
 */
export function OpdEmployeeDirectory({ result, query, canPropose }: OpdEmployeeDirectoryProps) {
  const { data, total, currentPage, lastPage } = result;

  return (
    <section className="mt-8 space-y-4" aria-labelledby="opd-employees-heading">
      <div>
        <h2 id="opd-employees-heading" className="flex items-center gap-2 text-base font-semibold">
          <BookUser className="size-5 text-primary" aria-hidden="true" />
          Pegawai Perangkat Daerah
          {total > 0 && <span className="text-sm font-normal text-muted-foreground">({total})</span>}
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Menurut SIMAS Hebat. Pilih pegawai untuk diajukan sebagai petugas atau Kabid pemeriksa; pengajuan
          disetujui tim Diskominfo. Data SIMAS masih dilengkapi bertahap, jadi pegawai yang belum tampil tetap
          dapat diajukan dengan mengetik NIP-nya di formulir di bawah.
        </p>
      </div>

      <form action="/team" method="get" className="flex max-w-md items-center gap-2" role="search">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
          <Input
            name="q"
            defaultValue={query}
            placeholder="Cari nama, NIP, atau jabatan..."
            aria-label="Cari pegawai"
            className="pl-9"
            maxLength={100}
          />
        </div>
        <Button type="submit" variant="outline">Cari</Button>
      </form>

      {data.length === 0 ? (
        query !== "" || total > 0 ? (
          <EmptyState title="Tidak ada yang cocok" description="Ubah kata kunci pencariannya." />
        ) : (
          <EmptyState
            title="Belum ada data SIMAS untuk perangkat daerah ini"
            description="Datanya sedang dilengkapi. Sementara itu, ajukan pegawai dengan mengetik NIP-nya di formulir di bawah."
          />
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
              {data.map((employee) => {
                // Saran saja; admin dapat menggantinya di formulir. Operator
                // yang ternyata Kabid tetap dapat diajukan menjadi Kabid.
                const isOperator = employee.officer_role === OPERATOR_ROLE;
                const suggestedRole = employee.is_struktural || isOperator ? KABID_ROLE : OPERATOR_ROLE;
                const showPropose =
                  canPropose && !employee.pending_role && employee.officer_role !== KABID_ROLE && (!employee.officer_role || isOperator);

                return (
                  <TableRow key={employee.nip}>
                    <TableCell>
                      <div className="font-medium text-foreground">{employee.name ?? "Tanpa nama"}</div>
                      <div className="font-mono text-xs text-muted-foreground">{employee.nip}</div>
                    </TableCell>
                    <TableCell>
                      <div className="text-sm text-foreground">{employee.jabatan ?? "Belum tercatat"}</div>
                      {employee.unit && <div className="text-xs text-muted-foreground">{employee.unit}</div>}
                      {employee.is_struktural && (
                        <Badge variant="outline" className="mt-1">Struktural</Badge>
                      )}
                    </TableCell>
                    <TableCell>
                      {employee.officer_role ? (
                        <Badge variant="default">{employee.officer_role_label}</Badge>
                      ) : employee.pending_role ? (
                        <Badge variant="secondary">Diajukan: {employee.pending_role_label}</Badge>
                      ) : (
                        <span className="text-sm text-muted-foreground">Belum petugas</span>
                      )}
                    </TableCell>
                    <TableCell className="text-right">
                      {showPropose ? (
                        <Button asChild size="sm" variant="outline" className="gap-1.5">
                          {/* Tanpa scroll={false}: di Next 16 itu juga membuang
                              anchor, dan halaman tidak bergulir ke formulir. */}
                          <Link href={`${hrefWith({ q: query, page: currentPage, propose: employee.nip, role: suggestedRole })}#ajukan-petugas`}>
                            <UserPlus className="size-4" aria-hidden="true" />
                            {isOperator ? "Ajukan jadi Kabid" : "Ajukan"}
                          </Link>
                        </Button>
                      ) : null}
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
          <span className="text-muted-foreground">Halaman {currentPage} dari {lastPage}</span>
          <div className="flex gap-2">
            {currentPage > 1 ? (
              <Button asChild size="sm" variant="outline">
                <Link href={hrefWith({ q: query, page: currentPage - 1 })}>Sebelumnya</Link>
              </Button>
            ) : (
              <Button size="sm" variant="outline" disabled>Sebelumnya</Button>
            )}
            {currentPage < lastPage ? (
              <Button asChild size="sm" variant="outline">
                <Link href={hrefWith({ q: query, page: currentPage + 1 })}>Berikutnya</Link>
              </Button>
            ) : (
              <Button size="sm" variant="outline" disabled>Berikutnya</Button>
            )}
          </div>
        </nav>
      )}
    </section>
  );
}
