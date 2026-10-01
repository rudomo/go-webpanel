import { NextResponse } from 'next/server';
import type { DistrictCoord } from '@/features/dashboard/districts';

/**
 * Koordinat kecamatan, diambil di server lalu diteruskan ke peramban.
 *
 * 📌 **Kenapa route ini ada.** Versi sebelumnya memanggil backend **langsung
 * dari peramban**. Itu satu-satunya pemanggilan di panel yang keluar dari
 * origin sendiri, jadi ia ikut terikat konfigurasi CORS server — dan begitu
 * daftar origin di sana tidak memuat domain panel, peta mati total dengan
 * galat CORS di konsol sementara semua halaman lain tetap jalan.
 *
 Panel punya dua jalan keluar:
 *   - server harus menambahkan setiap origin panel ke daftar CORS-nya
 *     (dan setiap domain baru — dev, staging, produksi — harus diisi
 *     satu per satu, dan lupa satu saja berarti peta kosong), atau
 *   - panel meneruskan lewat origin sendiri seperti yang dilakukan route
 *     handler lain di sini.
 *
 * Yang kedua dipilih. Datanya sendiri bersifat publik dan tidak berubah
 * selama aplikasi hidup, jadi di-cache di sisi server pun aman.
 */
export async function GET() {
  const base = process.env.API_BASE_URL ?? 'http://localhost:8000';
  const path = '/api/v1/aspirations/regions/districts';

  try {
    const res = await fetch(`${base}${path}`, {
      headers: { Accept: 'application/json' },
      next: { revalidate: 86_400 },
      signal: AbortSignal.timeout(10_000),
    });

    if (!res.ok) {
      return NextResponse.json(
        { message: `Server wilayah menjawab ${res.status}.` },
        { status: 502 },
      );
    }

    const json = (await res.json()) as { data?: DistrictCoord[] };
    const data = (json.data ?? []).filter(
      (d) =>
        typeof d?.code === 'string' &&
        typeof d?.latitude === 'number' &&
        typeof d?.longitude === 'number',
    );

    return NextResponse.json(
      { data },
      { headers: { 'Cache-Control': 'public, max-age=3600' } },
    );
  } catch {
    // Peta boleh gagal; jangan sampai galatnya terasa seperti panel rusak.
    return NextResponse.json(
      { message: 'Server wilayah tidak dapat dihubungi.' },
      { status: 502 },
    );
  }
}
