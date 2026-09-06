"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import { Search, User, Loader2, X } from "lucide-react";
import { fetchKeycloakUsers, type KeycloakUser } from "../api";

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
  value?: string;
  onChange: (email: string, user?: KeycloakUser) => void;
};

export function ValidatorSearch({ onChange }: ValidatorSearchProps) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<KeycloakUser[]>([]);
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);
  const [selectedUser, setSelectedUser] = useState<KeycloakUser | null>(null);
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
    if (q.trim().length < 2) {
      setResults([]);
      setOpen(false);
      return;
    }

    try {
      setLoading(true);
      const users = await fetchKeycloakUsers(q);
      setResults(users.slice(0, 10));
      setOpen(true);
    } catch {
      setResults([]);
    } finally {
      setLoading(false);
    }
  }, []);

  const handleQueryChange = (val: string) => {
    setQuery(val);
    // Jika user mengedit, clear pilihan sebelumnya
    if (selectedUser) {
      setSelectedUser(null);
      onChange("");
    }

    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => search(val), 300);
  };

  const handleSelect = (user: KeycloakUser) => {
    setSelectedUser(user);
    setQuery(user.name);
    setOpen(false);
    onChange(user.email, user);
  };

  const handleClear = () => {
    setQuery("");
    setResults([]);
    setSelectedUser(null);
    onChange("");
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
          onFocus={() => results.length > 0 && setOpen(true)}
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

      {selectedUser && (
        <div className="mt-2 flex items-center gap-2 rounded-xl bg-muted/50 px-3 py-2 text-sm">
          <User className="size-4 shrink-0 text-primary" aria-hidden="true" />
          <span className="font-medium">{selectedUser.name}</span>
          <span className="text-muted-foreground">·</span>
          <span className="text-xs text-muted-foreground">{selectedUser.nip}</span>
          <span className="text-muted-foreground">·</span>
          <span className="text-xs text-muted-foreground">{selectedUser.email}</span>
        </div>
      )}

      {open && results.length > 0 && (
        <ul className="absolute z-50 mt-1 max-h-60 w-full overflow-y-auto rounded-xl border bg-popover p-1 text-sm shadow-md" role="listbox">
          {results.map((user) => (
            <li
              key={user.id}
              role="option"
              aria-selected={selectedUser?.id === user.id}
              onClick={() => handleSelect(user)}
              className="flex cursor-pointer items-center gap-3 rounded-lg px-3 py-2.5 hover:bg-accent hover:text-accent-foreground"
            >
              <User className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium">{user.name}</p>
                <p className="truncate text-xs text-muted-foreground">
                  NIP: {user.nip} · {user.email}
                </p>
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
