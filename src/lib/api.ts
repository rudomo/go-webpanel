// Server-side: panggil backend langsung (tidak ada CORS).
// Client-side: path relatif agar melewati rewrite Next.js (mencegah CORS).
const isServer = typeof window === "undefined";
const BASE_URL = isServer
  ? (process.env.API_BASE_URL ?? "http://localhost:8000")
  : "";
const PREFIX = '/api/v1/staff/aspirations';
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

async function request<T>(path: string, { method = 'GET', body, token, signal, cache }: FetchOptions = {}): Promise<T> {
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
    const res = await fetch(`${BASE_URL}${PREFIX}${path}`, {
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

      const message = typeof parsed === 'object' && parsed !== null && 'message' in parsed ? String((parsed as { message: unknown }).message) : text || `Permintaan gagal (${res.status})`;

      throw new ApiError(res.status, message, parsed);
    }

    if (res.status === 204) {
      return undefined as T;
    }

    return (await res.json()) as T;
  } catch (error) {
    if (error instanceof Error && (error.name === 'AbortError' || error.message.includes('aborted'))) {
      throw new Error('Waktu permintaan habis (timeout). Server backend lambat merespons.');
    }
    throw error;
  } finally {
    clearTimeout(timeout);
  }
}

export const api = {
  get<T>(path: string, opts?: Omit<FetchOptions, 'method' | 'body'>) {
    return request<T>(path, { ...opts, method: 'GET' });
  },

  post<T>(path: string, body?: unknown, opts?: Omit<FetchOptions, 'method'>) {
    return request<T>(path, { ...opts, method: 'POST', body });
  },

  delete<T>(path: string, opts?: Omit<FetchOptions, 'method' | 'body'>) {
    return request<T>(path, { ...opts, method: 'DELETE' });
  },
};
