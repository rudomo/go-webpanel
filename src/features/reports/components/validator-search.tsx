"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import { Search, User, Loader2, X } from "lucide-react";
import { fetchVerifiers, type Verifier, type VerifierResult } from "../api";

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
 */
type ValidatorSearchProps = {
  /** Verifikator yang sedang terpilih. Dikelola induk — jadi satu-satunya
   *  sumber kebenaran, supaya validasi tidak bergantung pada keadaan internal
   *  yang bisa tertinggal. */
  value: Verifier | null;
  onChange: (user: Verifier | null) => void;
  /** Token petugas — daftar calon disaring server menurut OPD-nya. */
  token: string;
  /** Kode laporan, supaya server dapat mengecualikan penangannya sendiri. */
  reportCode?: string;
};

export function ValidatorSearch({ value, onChange, token, reportCode }: ValidatorSearchProps) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<Verifier[]>([]);
  const [reason, setReason] = useState<VerifierResult["reason"]>();
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const wrapperRef = useRef<HTMLDivElement>(null);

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
    // Menghapus guard clause panjang minimal 2 karakter
    // agar bisa mencari data saat query kosong
    try {
      setLoading(true);
      const res = await fetchVerifiers(token, q, reportCode);
      const filtered = res.data.filter((u) => u.opd_name !== null);
      setResults(filtered.slice(0, 10));
      setReason(res.reason);
      setOpen(true);
    } catch {
      setResults([]);
      setReason(undefined);
    } finally {
      setLoading(false);
    }
  }, [token, reportCode]);

  const handleQueryChange = (val: string) => {
    setQuery(val);
    // Jika user mengedit, lepas pilihan sebelumnya
    if (value) onChange(null);

    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => search(val), 300);
  };

  const handleFocus = () => {
    if (query.trim().length === 0) {
      search('');
    } else {
      setOpen(true);
    }
  };

  const handleSelect = (user: Verifier) => {
    setQuery(user.name);
    setOpen(false);
    onChange(user);
  };

  const handleClear = () => {
    setQuery("");
    setResults([]);
    onChange(null);
    setOpen(false);
  };

  return (
    <div ref={wrapperRef} className="relative">
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" aria-hidden="true" />
        <input
          type="text"
          placeholder="Ketik nama atau NIP Kabid..."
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

      {/* {value && (
        <div className="mt-2 flex items-center gap-2 rounded-xl bg-muted/50 px-3 py-2 text-sm">
          <User className="size-4 shrink-0 text-primary" aria-hidden="true" />
          <span className="font-medium">{value.name}</span>
          <span className="text-muted-foreground">·</span>
          <span className="text-xs text-muted-foreground">{value.email}</span>
          <span className="text-muted-foreground">·</span>
          <span className="text-xs text-muted-foreground">
            {value.opd_name ?? "Belum tertaut OPD"}
          </span>
        </div>
      )} */}

      {open && results.length === 0 && !loading && reason && (
        <p className="mt-2 rounded-lg bg-muted/50 px-3 py-2 text-xs text-muted-foreground">
          {reason === "no_verifier_in_opd"
            ? "Belum ada pemeriksa di perangkat daerah Anda. Hubungi admin untuk menetapkannya."
            : reason === "not_linked_to_opd"
              ? "Akun Anda belum tertaut ke perangkat daerah mana pun. Hubungi admin Registry."
              : "Tidak ada pegawai yang cocok. Periksa ejaannya."}
        </p>
      )}

      {open && results.length > 0 && (
        <ul className="absolute z-50 mt-1 max-h-60 w-full overflow-y-auto rounded-xl border bg-popover p-1 text-sm shadow-md" role="listbox">
          {results.map((user) => (
            <li
              key={user.id}
              role="option"
              aria-selected={value?.id === user.id}
              onClick={() => handleSelect(user)}
              className="flex cursor-pointer items-center gap-3 rounded-lg px-3 py-2.5 hover:bg-accent hover:text-accent-foreground"
            >
              <User className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium">{user.name}</p>
                {/* ⚠️ Nama OPD disebut, bukan hanya NIP. Dua pegawai bernama
                    mirip tidak dapat dibedakan dari namanya saja, dan OPD
                    adalah yang paling menentukan siapa yang tepat memeriksa. */}
                <p className="truncate text-xs text-muted-foreground">
                  {user.email}
                  {user.opd_name ? ` · ${user.opd_name}` : ""}
                </p>
                {user.membership === "unlinked" && (
                  // Keadaan ini nyata: rencana registry mencatat 44% pengguna
                  // belum tertaut OPD mana pun. Warga panel berhak tahu
                  // sebabnya, bukan menyimpulkan daftarnya rusak.
                  <p className="truncate text-[11px] text-amber-600 dark:text-amber-500">
                    Belum tertaut OPD — hubungi admin Registry
                  </p>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}

      {open && query.length >= 2 && !loading && results.length === 0 && (
        <div className="absolute z-50 mt-1 w-full rounded-xl border bg-popover p-4 text-center text-sm text-muted-foreground shadow-md">
          Tidak ditemukan pegawai dengan kata kunci tersebut.
        </div>
      )}
    </div>
  );
}
