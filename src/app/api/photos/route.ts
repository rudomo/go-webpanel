import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { allowedPhotoHosts, validatePhotoUrl } from '@/lib/photo-proxy-guard';

/**
 * Proxy foto bukti.
 *
 * 📌 **Kenapa route ini ada.** URL foto dari MinIO masih menunjuk ke
 * `http://IP:port` internal. Panel berjalan di HTTPS, jadi peramban memblokir
 * setiap permintaan `http://` sebagai mixed content — foto tidak pernah tampil,
 * padahal berkasnya ada dan unggahannya berhasil. Route ini meneruskan
 * permintaan dari server (yang bisa menjangkau jaringan internal) lalu
 * mengirimkannya kembali sebagai HTTPS.
 *
 * **Ini solusi sementara.** Yang benar adalah menerbitkan MinIO di subdomain
 * dengan TLS; lihat bagian 5 di `docs/yang-dibutuhkan-server.md`. Saat itu
 * route ini boleh dihapus.
 *
 * ⚠️ **Route ini tidak boleh jadi proxy terbuka.** Tanpa allowlist, siapa pun
 * yang bisa menjangkau panel dapat memakainya untuk mengunduh apa saja dari
 * internet maupun jaringan internal — termasuk Metadata Service AWS di
 * `169.254.169.254`. Karena itu `PHOTO_PROXY_HOSTS` bersifat wajib: kosong
 * berarti route menolak semua permintaan. interwoven aturannya ada di
 * `src/lib/photo-proxy-guard.ts` beserta kasus uji its.
 */

const UPSTREAM_TIMEOUT_MS = 15_000;
const MAX_REDIRECTS = 3;

export async function GET(request: Request) {
  // Login lebih dulu: validasi tidak boleh membocorkan apa pun ke anonim.
  const session = await auth();
  if (!session) {
    return NextResponse.json(
      { message: 'Sesi tidak valid atau telah berakhir.' },
      { status: 401 },
    );
  }

  const allowed = allowedPhotoHosts(process.env.PHOTO_PROXY_HOSTS);
  const first = validatePhotoUrl(
    new URL(request.url).searchParams.get('url'),
    allowed,
  );
  if (!first.ok) {
    return NextResponse.json({ message: first.message }, { status: first.status });
  }

  // Redirect diperiksa manual. `redirect: 'follow'` akan mengikuti tujuan
  // tanpa sempat diperiksa, jadi lompatan pertama bisa masuk ke host di luar
  // allowlist — persis yang ingin dihindari.
  let current = first.url;

  for (let hop = 0; hop < MAX_REDIRECTS; hop++) {
    let upstream: Response;
    try {
      upstream = await fetch(current, {
        redirect: 'manual',
        signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS),
        headers: { Accept: 'image/*' },
      });
    } catch {
      return NextResponse.json(
        { message: 'Server penyimpanan foto tidak dapat dihubungi.' },
        { status: 502 },
      );
    }

    if (upstream.status >= 300 && upstream.status < 400) {
      const location = upstream.headers.get('location');
      if (!location) {
        return NextResponse.json(
          { message: 'Server foto mengirim pengalihan tanpa tujuan.' },
          { status: 502 },
        );
      }
      let next: URL;
      try {
        next = new URL(location, current);
      } catch {
        return NextResponse.json(
          { message: 'Pengalihan dari server foto tidak valid.' },
          { status: 502 },
        );
      }
      const checked = validatePhotoUrl(next.toString(), allowed);
      if (!checked.ok) {
        return NextResponse.json(
          { message: 'Server foto mencoba mengalihkan ke tujuan yang tidak diizinkan.' },
          { status: 403 },
        );
      }
      current = checked.url;
      continue;
    }

    if (!upstream.ok) {
      // Tanda tangan S3 paling sering gagal karena kedaluwarsa, bukan karena
      // berkasnya hilang. Pesannya dibiarkan apa adanya agar petugas sempat
      // memuat ulang halaman dan meminta tautan baru.
      const expired = upstream.status === 403;
      return NextResponse.json(
        {
          message: expired
            ? 'Tautan foto sudah kedaluwarsa. Muat ulang halaman untuk meminta tautan baru.'
            : `Server penyimpanan foto menjawab ${upstream.status}.`,
        },
        { status: upstream.status === 404 ? 404 : 502 },
      );
    }

    const contentType = upstream.headers.get('content-type') ?? '';
    // Hanya gambar yang diteruskan. Tanpa ini, route ini bisa dipakai
    // memancing peramban mengunduh HTML atau skrip dari host internal.
    if (!contentType.toLowerCase().startsWith('image/')) {
      return NextResponse.json(
        { message: 'Berkas yang diminta bukan gambar.' },
        { status: 415 },
      );
    }

    return new NextResponse(upstream.body, {
      status: 200,
      headers: {
        'Content-Type': contentType,
        // Tautan upstream kedaluwarsa ±15 menit, jadi tidak boleh disimpan
        // lama di cache peramban atau CDN Cloudflare.
        'Cache-Control': 'private, no-store',
        'X-Content-Type-Options': 'nosniff',
      },
    });
  }

  return NextResponse.json(
    { message: 'Terlalu banyak pengalihan dari server penyimpanan foto.' },
    { status: 502 },
  );
}
