// Server-side: panggil backend langsung (tidak ada CORS).
// Client-side: path relatif agar melewati rewrite Next.js (mencegah CORS).
const isServer = typeof window === "undefined";
const BASE_URL = isServer
  ? (process.env.API_BASE_URL ?? "http://localhost:8000")
  : "";
// Dua kelompok endpoint staf: aspirasi (laporan) dan registry (direktori
// pegawai/OPD). Keduanya memakai token pegawai yang sama, tetapi prefix-nya
// berbeda — lihat `registryApi` di bawah.
const ASPIRATIONS_PREFIX = '/api/v1/staff/aspirations';
const REGISTRY_PREFIX = '/api/v1/staff/registry';
const TIMEOUT_MS = 30_000;

export class ApiError extends Error {
  status: number;
  body: unknown;

  constructor(status: number, message: string, body: unknown) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.body = body;
  }
}

type FetchOptions = {
  method?: string;
  body?: unknown;
  token?: string;
  signal?: AbortSignal;
  // Pengecekan akses harus selalu membaca data terbaru dari backend.
  cache?: RequestCache;
};

async function request<T>(prefix: string, path: string, { method = 'GET', body, token, signal, cache }: FetchOptions = {}): Promise<T> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), TIMEOUT_MS);

  const headers: Record<string, string> = {
    Accept: 'application/json',
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }

  const externalSignal = signal ? AbortSignal.any([signal, controller.signal]) : controller.signal;

  try {
    const res = await fetch(`${BASE_URL}${prefix}${path}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal: externalSignal,
      cache,
    });

    if (!res.ok) {
      const text = await res.text().catch(() => '');
      let parsed: unknown;
      try {
        parsed = JSON.parse(text);
      } catch {
        parsed = text;
      }

      // Nawasara menjawab penolakan alur sebagai `{error: {code, message}}`,
      // bukan `{message}`. Tanpa membaca keduanya, petugas melihat JSON mentah
      // alih-alih kalimat yang ditulis server untuknya.
      const body = typeof parsed === 'object' && parsed !== null ? (parsed as { message?: unknown; error?: { message?: unknown } }) : null;
      const serverMessage = body?.error?.message ?? body?.message;
      const message = typeof serverMessage === 'string' && serverMessage.trim() ? serverMessage : text || `Permintaan gagal (${res.status})`;

      throw new ApiError(res.status, message, parsed);
    }

    if (res.status === 204) {
      return undefined as T;
    }

    // Sebagian endpoint sukses mengembalikan body kosong / bukan JSON.
    // Jangan jadikan itu galat palsu — yang penting statusnya sudah OK.
    const text = await res.text();
    if (!text.trim()) return undefined as T;
    try {
      return JSON.parse(text) as T;
    } catch {
      return undefined as T;
    }
  } catch (error) {
    if (error instanceof Error && (error.name === 'AbortError' || error.message.includes('aborted'))) {
      throw new Error('Waktu permintaan habis (timeout). Server backend lambat merespons.');
    }
    throw error;
  } finally {
    clearTimeout(timeout);
  }
}

function createClient(prefix: string) {
  return {
    get<T>(path: string, opts?: Omit<FetchOptions, 'method' | 'body'>) {
      return request<T>(prefix, path, { ...opts, method: 'GET' });
    },

    post<T>(path: string, body?: unknown, opts?: Omit<FetchOptions, 'method'>) {
      return request<T>(prefix, path, { ...opts, method: 'POST', body });
    },

    delete<T>(path: string, opts?: Omit<FetchOptions, 'method' | 'body'>) {
      return request<T>(prefix, path, { ...opts, method: 'DELETE' });
    },
  };
}

// Laporan & verifikasi (paket `nawasara/aspirations`).
export const api = createClient(ASPIRATIONS_PREFIX);

// Direktori pegawai/OPD (paket `nawasara/registry`). Dipakai server-side,
// mis. untuk mencari rekan satu OPD berdasarkan jabatan.
export const registryApi = createClient(REGISTRY_PREFIX);
