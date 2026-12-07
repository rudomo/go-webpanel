"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import { Search, User, Loader2, X } from "lucide-react";
import {
  fetchOpdEmployees,
  fetchVerifiers,
  type OpdEmployee,
  type OpdEmployeeResult,
  type Verifier,
} from "../api";

/**
 * Pencarian pegawai untuk memilih siapa yang akan memverifikasi laporan.
 *
 * Namanya "validator", bukan "kabid": yang dicari di sini adalah PERANNYA
 * dalam alur — orang yang memeriksa hasil penanganan — dan peran itu tidak
 * selalu dipegang Kepala Bidang di setiap OPD.
 *
 * ⚠️ Nilai peran di Keycloak tetap `kabid` (lihat `lib/roles.ts`). Itu bukan
 * pilihan penamaan kita, melainkan nama yang sudah terpasang di realm — dan
 * mengubahnya di sini membuat panel berhenti mengenali verifikator.
 *
 * Label yang dibaca petugas tetap menyebut "Kabid", karena itu istilah yang
 * dipakai di kantor.
 *
 * ## Dua langkah, dua endpoint
 *
 * 1. Daftar nama dari direktori SIMAS (`/api/opd/employees`), disaring
 *    jabatannya di server menurut `GO_ALLOWED_JABATAN`. Endpoint ini hanya
 *    memberi NIP.
 * 2. Saat dipilih, NIP diresolusikan lewat `/verifiers` untuk memperoleh
 *    `users.id` — nilai yang dituntut `POST /submit` — sekaligus memastikan
 *    orang itu memang berhak memverifikasi.
 */
type ValidatorSearchProps = {
  /** Verifikator yang sedang terpilih. Dikelola induk — jadi satu-satunya
   *  sumber kebenaran, supaya validasi tidak bergantung pada keadaan internal
   *  yang bisa tertinggal. */
  value: Verifier | null;
  onChange: (user: Verifier | null) => void;
  /** Token petugas — dipakai untuk resolusi NIP ke `users.id`. */
  token: string;
  /** Kode laporan, supaya server dapat mengecualikan penangannya sendiri. */
  reportCode?: string;
};

function emptyReasonText(
  reason: OpdEmployeeResult["reason"],
  query: string,
): string {
  switch (reason) {
    case "jabatan_not_configured":
      return "Daftar jabatan pemeriksa belum diatur di server (GO_ALLOWED_JABATAN). Hubungi admin.";
    case "not_linked_to_opd":
      return "Akun Anda belum tertaut ke perangkat daerah mana pun. Hubungi admin Registry.";
    case "no_match":
      return query.trim()
        ? "Tidak ada pegawai dengan jabatan tersebut. Periksa ejaannya."
        : "Belum ada pegawai dengan jabatan pemeriksa di perangkat daerah ini.";
    default:
      return "Tidak ada pegawai yang cocok. Periksa ejaannya.";
  }
}

export function ValidatorSearch({
  value,
  onChange,
  token,
  reportCode,
}: ValidatorSearchProps) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<OpdEmployee[]>([]);
  const [reason, setReason] = useState<OpdEmployeeResult["reason"]>();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // NIP yang sedang diresolusikan ke `users.id`; sekaligus penanda baris mana
  // yang menampilkan spinner.
  const [resolving, setResolving] = useState<string | null>(null);
  const [selectError, setSelectError] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const wrapperRef = useRef<HTMLDivElement>(null);
  // Jawaban lama tidak boleh menimpa jawaban baru saat petugas mengetik cepat.
  const requestRef = useRef(0);

  // Tutup dropdown saat klik di luar
  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const search = useCallback(async (q: string) => {
    const requestId = ++requestRef.current;
    try {
      setLoading(true);
      setError(null);
      setSelectError(null);
      const res = await fetchOpdEmployees(q);
      // Abaikan bila sudah ada pencarian yang lebih baru.
      if (requestId !== requestRef.current) return;
      setResults(res.data);
      setReason(res.reason);
      setOpen(true);
    } catch (err) {
      if (requestId !== requestRef.current) return;
      setResults([]);
      setReason(undefined);
      setError(
        err instanceof Error ? err.message : "Gagal memuat daftar pegawai.",
      );
      setOpen(true);
    } finally {
      if (requestId === requestRef.current) setLoading(false);
    }
  }, []);

  const handleQueryChange = (val: string) => {
    setQuery(val);
    setSelectError(null);
    // Jika user mengedit, lepas pilihan sebelumnya
    if (value) onChange(null);

    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => void search(val), 300);
  };

  const handleFocus = () => {
    // Setelah memilih, fokus ulang tidak perlu membuka daftar lama.
    if (value) return;
    if (query.trim().length === 0) {
      void search("");
    } else {
      setOpen(true);
    }
  };

  const handleSelect = async (employee: OpdEmployee) => {
    if (resolving) return;

    setSelectError(null);
    setResolving(employee.nip);
    try {
      // NIP dicari di `/verifiers`: endpoint itulah yang mengenal `users.id`
      // sekaligus memastikan orangnya berhak memverifikasi.
      const res = await fetchVerifiers(token, employee.nip, reportCode);
      // Respons `/verifiers` belum memuat NIP, jadi nama dipakai sebagai
      // pembeda bila server mengembalikan lebih dari satu baris. Pencarian
      // NIP hampir selalu menyisakan satu orang.
      const wantedName = employee.name.trim().toLowerCase();
      const match =
        res.data.find((u) => (u.nip ?? "").trim() === employee.nip.trim()) ??
        res.data.find(
          (u) => u.name.trim().toLowerCase() === wantedName,
        ) ??
        (res.data.length === 1 ? res.data[0] : undefined);

      if (!match) {
        setSelectError(
          `${employee.name} tampil dari data jabatan, tetapi belum ditetapkan sebagai pemeriksa di Nawasara. Hubungi admin untuk menetapkannya.`,
        );
        return;
      }

      setQuery(employee.name);
      setResults([]);
      setReason(undefined);
      setOpen(false);
      onChange(match);
    } catch (err) {
      setSelectError(
        err instanceof Error
          ? err.message
          : "Gagal memeriksa status pemeriksa pegawai ini.",
      );
    } finally {
      setResolving(null);
    }
  };

  const handleClear = () => {
    setQuery("");
    setResults([]);
    setReason(undefined);
    setError(null);
    setSelectError(null);
    onChange(null);
    setOpen(false);
  };

  return (
    <div ref={wrapperRef} className="relative">
      <div className="relative">
        <Search
          className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground"
          aria-hidden="true"
        />
        <input
          type="text"
          placeholder="Ketik nama, NIP, atau jabatan…"
          value={query}
          onChange={(e) => handleQueryChange(e.target.value)}
          onFocus={handleFocus}
          className="flex h-11 w-full rounded-xl border border-input bg-background px-10 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50"
          autoComplete="off"
        />
        {loading && (
          <Loader2 className="absolute right-3 top-1/2 -translate-y-1/2 size-4 animate-spin text-muted-foreground" />
        )}
        {!loading && query && (
          <button
            type="button"
            onClick={handleClear}
            className="absolute right-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground hover:text-foreground"
            aria-label="Hapus pencarian"
          >
            <X className="size-4" />
          </button>
        )}
      </div>

      {selectError && (
        <p className="mt-2 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-700 dark:bg-amber-950/40 dark:text-amber-300">
          {selectError}
        </p>
      )}

      {error && !loading && (
        <div className="mt-2 rounded-lg border border-destructive/40 bg-destructive/5 px-3 py-2 text-xs">
          <p className="text-destructive">{error}</p>
          <button
            type="button"
            onClick={() => void search(query)}
            className="mt-1 font-medium text-destructive underline underline-offset-2"
          >
            Coba lagi
          </button>
        </div>
      )}

      {open && !error && results.length === 0 && !loading && reason && (
        <p className="mt-2 rounded-lg bg-muted/50 px-3 py-2 text-xs text-muted-foreground">
          {emptyReasonText(reason, query)}
        </p>
      )}

      {open && !error && results.length > 0 && (
        <ul
          className="absolute z-50 mt-1 max-h-60 w-full overflow-y-auto rounded-xl border bg-popover p-1 text-sm shadow-md"
          role="listbox"
        >
          {results.map((employee) => {
            const isResolving = resolving === employee.nip;
            return (
              <li
                key={employee.nip}
                role="option"
                aria-selected={
                  (value?.name ?? "").trim().toLowerCase() ===
                  employee.name.trim().toLowerCase()
                }
                aria-busy={isResolving}
                onClick={() => void handleSelect(employee)}
                className="flex cursor-pointer items-center gap-3 rounded-lg px-3 py-2.5 hover:bg-accent hover:text-accent-foreground"
              >
                <User
                  className="size-4 shrink-0 text-muted-foreground"
                  aria-hidden="true"
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium">{employee.name}</p>
                  {/* Jabatan dan unit yang membedakan dua pegawai bernama
                      mirip — dan jabatan itulah yang dicari petugas. */}
                  <p className="truncate text-xs text-muted-foreground">
                    {employee.jabatan ?? "Jabatan belum tersinkron"}
                    {employee.unit ? ` · ${employee.unit}` : ""}
                  </p>
                  <p className="truncate text-[11px] text-muted-foreground">
                    NIP {employee.nip}
                  </p>
                </div>
                {isResolving && (
                  <Loader2
                    className="size-4 shrink-0 animate-spin text-muted-foreground"
                    aria-label="Memeriksa status pemeriksa"
                  />
                )}
              </li>
            );
          })}
        </ul>
      )}

      {open &&
        !error &&
        query.trim().length >= 2 &&
        !loading &&
        results.length === 0 &&
        !reason && (
          <div className="absolute z-50 mt-1 w-full rounded-xl border bg-popover p-4 text-center text-sm text-muted-foreground shadow-md">
            Tidak ditemukan pegawai dengan kata kunci tersebut.
          </div>
        )}
    </div>
  );
}
