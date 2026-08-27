import { NextRequest, NextResponse } from "next/server";

type BackendUser = {
  id: string;
  username: string;
  name: string;
  first_name?: string;
  last_name?: string;
  nip: string;
  email: string;
  email_verified?: boolean;
  enabled: boolean;
  created_at?: string;
};

type Cache = {
  users: BackendUser[];
  expiresAt: number;
};

const CACHE_TTL_MS = 5 * 60 * 1000; // 5 menit
let cache: Cache | null = null;

async function fetchAllUsers(token: string): Promise<BackendUser[]> {
  const base = "https://nawasara.ponorogo.go.id/api/v1/keycloak/users";
  const headers = {
    Authorization: `Bearer ${token}`,
    Accept: "application/json",
  };

  // Halaman pertama untuk tahu total
  const first = await fetch(`${base}?per_page=100&page=1`, { headers });
  if (!first.ok) throw new Error(`Gagal memuat data pegawai (${first.status})`);
  const firstJson = await first.json();
  const all: BackendUser[] = firstJson.data ?? [];
  const lastPage = firstJson.meta?.last_page ?? 1;

  // Fetch sisa halaman secara paralel (batch 10)
  const BATCH = 10;
  for (let start = 2; start <= lastPage; start += BATCH) {
    const pages = Array.from({ length: Math.min(BATCH, lastPage - start + 1) }, (_, i) => start + i);
    const results = await Promise.all(
      pages.map((p) =>
        fetch(`${base}?per_page=100&page=${p}`, { headers })
          .then((r) => (r.ok ? r.json() : { data: [] }))
          .catch(() => ({ data: [] })),
      ),
    );
    for (const r of results) {
      if (r.data) all.push(...r.data);
    }
  }

  return all;
}

async function getUsers(token: string): Promise<BackendUser[]> {
  if (cache && Date.now() < cache.expiresAt) {
    return cache.users;
  }

  const users = await fetchAllUsers(token);
  cache = { users, expiresAt: Date.now() + CACHE_TTL_MS };
  return users;
}

export async function GET(req: NextRequest) {
  const search = req.nextUrl.searchParams.get("search") ?? "";

  if (search.trim().length < 2) {
    return NextResponse.json({ data: [], meta: { total: 0 } });
  }

  const token = process.env.KABID_API_TOKEN;
  if (!token) {
    return NextResponse.json(
      { message: "Token API Kabid belum dikonfigurasi" },
      { status: 500 },
    );
  }

  try {
    const allUsers = await getUsers(token);
    const query = search.trim().toLowerCase();

    const users = allUsers.filter(
      (u) =>
        u.enabled &&
        (u.name?.toLowerCase().includes(query) ||
          u.nip?.includes(query) ||
          u.email?.toLowerCase().includes(query)),
    );

    return NextResponse.json({
      data: users,
      meta: { total: users.length, cached: cache !== null },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Gagal memuat data pegawai";
    return NextResponse.json({ message }, { status: 500 });
  }
}
