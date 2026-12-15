"use client";

import { ApiError } from "./api";

type Refresh = () => Promise<string | null>;

/**
 * Jalankan aksi dengan token, lalu sekali coba segarkan sesi bila server
 * menolak token (401). Menangani token kedaluwarsa/tidak valid tanpa
 * memaksa petugas mengetik ulang saat refresh token masih hidup.
 */
export async function withTokenRefresh<T>(
  initialToken: string,
  refresh: Refresh,
  run: (token: string) => Promise<T>,
): Promise<T> {
  try {
    return await run(initialToken);
  } catch (error) {
    if (!(error instanceof ApiError) || error.status !== 401) throw error;

    const nextToken = await refresh();
    if (!nextToken || nextToken === initialToken) throw error;

    return await run(nextToken);
  }
}

export function isUnauthorized(error: unknown): boolean {
  return error instanceof ApiError && error.status === 401;
}
