"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import { Search, User, Loader2, X } from "lucide-react";
import { fetchVerifiers, type Verifier, type VerifierResult } from "../api";

/**
 * Pemilih pemeriksa untuk modal "Serahkan ke Kabid".
 *
 * Namanya "validator", bukan "kabid": yang dicari di sini adalah PERANNYA
 * dalam alur — orang yang memeriksa hasil penanganan — dan peran itu tidak
 * selalu dipegang Kepala Bidang di setiap OPD. Label yang dibaca petugas
 * tetap menyebut "Kabid", karena itu istilah yang dipakai di kantor.
 *
 * ## Sumber
 *
 * Daftar diambil dari endpoint verifiers (`/verifiers`): hanya pegawai dinas
 * yang sama yang SUDAH dijadikan pemeriksa lewat menu Kelola Pemeriksa.
 * Ini bukan lagi daftar berdasarkan jabatan SIMAS/GO_ALLOWED_JABATAN.
 * Penyaringan hak (aktif, se-OPD, bukan diri sendiri, konteks laporan) tetap
 * ditegakkan server.
 */
type ValidatorSearchProps = {
  /** Verifikator yang sedang terpilih. Dikelola induk — jadi satu-satunya
   *  sumber kebenaran, supaya validasi tidak bergantung pada keadaan internal
   *  yang bisa tertinggal. */
  value: Verifier | null;
  onChange: (user: Verifier | null) => void;
  /** Token sesi petugas, dipakai untuk memanggil endpoint verifiers. */
  token?: string;
  /** Kode laporan agar server bisa menyaring pemeriksa sesuai konteks laporan. */
  reportCode?: string;
  /** Jangan tampilkan diri sendiri sebagai pilihan pemeriksa. */
  excludeEmail?: string | null;
  excludeName?: string | null;
};

function emptyReasonText(
  reason: VerifierResult["reason"],
  query: string,
): string {
  switch (reason) {
    case "no_verifier_in_opd":
      return "Belum ada pemeriksa yang ditetapkan di perangkat daerah ini. Tetapkan dulu lewat menu Kelola Pemeriksa.";
    case "not_linked_to_opd":
      return "Akun Anda belum tertaut ke perangkat daerah mana pun. Hubungi admin Registry.";
    case "no_match":
      return query.trim()
        ? "Tidak ada pemeriksa yang cocok. Periksa ejaannya."
        : "Belum ada pemeriksa yang bisa dipilih.";
    default:
      return "Tidak ada pemeriksa yang cocok. Periksa ejaannya.";
  }
}

function normalizePerson(value: string | null | undefined): string {
  return (value ?? "").trim().toLowerCase();
}

export function ValidatorSearch({
  value,
  onChange,
  token,
  reportCode,
  excludeEmail,
  excludeName,
}: ValidatorSearchProps) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<Verifier[]>([]);
  const [reason, setReason] = useState<VerifierResult["reason"]>();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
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
    if (!token) {
      setResults([]);
      setReason(undefined);
      setError("Sesi tidak valid. Silakan masuk kembali.");
      setOpen(true);
      return;
    }
    try {
      setLoading(true);
      setError(null);
      const res = await fetchVerifiers(token, q, reportCode);
      // Abaikan bila sudah ada pencarian yang lebih baru.
      if (requestId !== requestRef.current) return;
      const selfEmail = normalizePerson(excludeEmail);
      const selfName = normalizePerson(excludeName);
      const filtered = res.data.filter((v) => {
        const sameEmail = selfEmail && normalizePerson(v.email) === selfEmail;
        const sameName = selfName && normalizePerson(v.name) === selfName;
        return !(sameEmail || sameName);
      });
      setResults(filtered);
      // Bila satu-satunya hasil adalah diri sendiri, tampilkan sebagai kosong
      // agar petugas tidak bingung kenapa daftar tampak hilang.
      if (filtered.length === 0 && res.data.length > 0 && !res.reason) {
        setReason("no_match");
      } else {
        setReason(res.reason);
      }
      setOpen(true);
    } catch (err) {
      if (requestId !== requestRef.current) return;
      setResults([]);
      setReason(undefined);
      setError(err instanceof Error ? err.message : "Gagal memuat daftar pemeriksa.");
      setOpen(true);
    } finally {
      if (requestId === requestRef.current) setLoading(false);
    }
  }, [token, reportCode, excludeEmail, excludeName]);

  const handleQueryChange = (val: string) => {
    setQuery(val);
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

  const handleSelect = (verifier: Verifier) => {
    setQuery(verifier.name);
    setResults([]);
    setReason(undefined);
    setOpen(false);
    onChange(verifier);
  };

  const handleClear = () => {
    setQuery("");
    setResults([]);
    setReason(undefined);
    setError(null);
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
          placeholder="Ketik nama pemeriksa…"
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
          {results.map((verifier) => {
            const selected =
              value?.id != null && String(value.id) === String(verifier.id);
            return (
              <li
                key={String(verifier.id)}
                role="option"
                aria-selected={selected}
                onClick={() => handleSelect(verifier)}
                className="flex cursor-pointer items-center gap-3 rounded-lg px-3 py-2.5 hover:bg-accent hover:text-accent-foreground"
              >
                <User
                  className="size-4 shrink-0 text-muted-foreground"
                  aria-hidden="true"
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium">{verifier.name}</p>
                  <p className="truncate text-xs text-muted-foreground">
                    {verifier.opd_name ?? "Perangkat daerah"}
                    {verifier.email ? ` · ${verifier.email}` : ""}
                  </p>
                </div>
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
            Tidak ditemukan pemeriksa dengan kata kunci tersebut.
          </div>
        )}
    </div>
  );
}
