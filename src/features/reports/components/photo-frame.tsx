'use client';

import { useState } from 'react';
import { ImageOff, ShieldAlert } from 'lucide-react';

/**
 * Deteksi mixed content — foto yang pasti diblokir peramban.
 *
 * 📌 Panel berjalan di HTTPS, jadi `http://` di dalam halaman itu diblokir
 * seketika. Menunggu `onError` berarti satu request sia-sia per foto, dan
 * hostname internal server ikut terekam di log Cloudflare.
 *
 * Pengecualian `localhost`/`127.0.0.1`: peramban memperlakukannya sebagai
 * konteks tepercaya, jadi tidak diblokir.
 */
export function isInsecureMediaUrl(url: string): boolean {
  if (typeof window === 'undefined') return false;
  if (window.location.protocol !== 'https:') return false;
  if (!url.startsWith('http://')) return false;
  return !/^http:\/\/(localhost|127\.0\.0\.1)([:/]|$)/.test(url);
}

/**
 * Basis URL backend, dipakai untuk membetulkan host foto.
 *
 * 📌 Dibaca dari `NEXT_PUBLIC_API_BASE_URL`, bukan `API_BASE_URL`: komponen ini
 * berjalan di peramban, dan Next.js hanya menyuntikkan variabel ber-prefix
 * `NEXT_PUBLIC_` ke bundel klien. Nilainya sama dengan `API_BASE_URL` — di
 * Docker ia diturunkan dari build-arg yang sama, jadi cukup satu tempat ubah.
 *
 * Bila kosong, URL dibiarkan apa adanya (mode pengembangan lokal).
 */
const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL ?? '';

/**
 * Alamat untuk ditampilkan di peramban.
 *
 * 📌 **Host SELALU diambil dari `API_BASE_URL`**, apa pun host di URL aslinya
 * (`godash.ponorogo.go.id`, `localhost`, IP internal MinIO, ...). Foto dilayani
 * backend, bukan panel — kalau URL dibiarkan menunjuk host pemanggil API
 * (mis. godash), peramban akan meminta berkas yang panel tidak punya dan
 * gambar gagal tampil.
 *
 * Tanda tangan pada URL foto hanya menandatangani jalur (relatif), jadi
 * mengganti host tetap sah. Path dan query (berisi tanda tangan) dipertahankan.
 *
 * Foto yang terhalang mixed content diambil lewat `/api/photos`: panel
 * mengunduhnya dari jaringan internal, lalu mengirimkannya sebagai HTTPS.
 * Kalau proxy belum dikonfigurasi, route itu menjawab `503` dan
 * `PhotoUnavailable` menjelaskan sebabnya.
 */
export function browserPhotoUrl(url: string): string {
  let fixedUrl = url;
  if (API_BASE_URL) {
    if (url.startsWith('/')) {
      fixedUrl = `${API_BASE_URL}${url}`;
    } else {
      try {
        // Susun ulang: host dari API_BASE_URL, path/query/hash dari URL asli.
        // Menetapkan `.host` saja tidak membersihkan port asal (mis. :9000),
        // jadi host dibangun ulang dari awal.
        const parsed = new URL(url);
        fixedUrl = `${API_BASE_URL.replace(/\/+$/, '')}${parsed.pathname}${parsed.search}${parsed.hash}`;
      } catch {
        fixedUrl = url;
      }
    }
  }

  if (!isInsecureMediaUrl(fixedUrl)) return fixedUrl;
  return `/api/photos?url=${encodeURIComponent(fixedUrl)}`;
}

/** Host tanpa skema, TANPA query string berisi tanda tangan S3. */
function hostOf(url: string): string | null {
  try {
    return new URL(url).host;
  } catch {
    return null;
  }
}

type PhotoFrameProps = {
  url: string;
  alt: string;
  className?: string;
};

/**
 * `<img>` yang, jika gagal, menjelaskan penyebabnya alih-alih menghilang.
 *
 * Foto bukti adalah bukti. Kotak kosong tanpa tulisan membuat petugas
 * menyimpulkan panelnya rusak, padahal masalahnya ada di sisi server —
 * dan itu kabar yang perlu sampai ke orang yang bisa memperbaikinya.
 */
export function PhotoFrame({ url, alt, className }: PhotoFrameProps) {
  const [reason, setReason] = useState<'blocked' | 'unreachable' | null>(null);
  const src = browserPhotoUrl(url);

  if (reason) {
    return (
      <PhotoUnavailable url={url} alt={alt} className={className} reason={reason} />
    );
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt={alt}
      className={className}
      onError={() => setReason(isInsecureMediaUrl(url) ? 'blocked' : 'unreachable')}
    />
  );
}

function PhotoUnavailable({
  url,
  alt,
  className,
  reason,
}: PhotoFrameProps & { reason: 'blocked' | 'unreachable' }) {
  const host = hostOf(url);
  // Saat foto terhalang mixed content, panel mencoba lewat /api/photos.
  // Route itu menolak bila `PHOTO_PROXY_HOSTS` belum diisi di server.
  const viaProxy = reason === 'blocked';

  return (
    <div
      className={`flex flex-col items-center justify-center gap-2 bg-muted p-4 text-center ${className ?? ''}`}
      role="img"
      aria-label={`${alt} — tidak dapat ditampilkan`}
    >
      {viaProxy ? (
        <ShieldAlert className="size-6 shrink-0 text-muted-foreground" aria-hidden="true" />
      ) : (
        <ImageOff className="size-6 shrink-0 text-muted-foreground" aria-hidden="true" />
      )}
      <p className="text-xs font-semibold text-foreground">Foto tidak dapat ditampilkan</p>
      {viaProxy ? (
        <p className="text-[11px] leading-snug text-muted-foreground">
          Sumber foto memakai <code className="font-mono">http://</code> sehingga diblokir
          peramban. Panel mencoba meneruskanya, tetapi jalurnya belum dikonfigurasi di
          server.
        </p>
      ) : (
        <p className="text-[11px] leading-snug text-muted-foreground">
          Server penyimpanan foto tidak dapat dihubungi, atau tautannya sudah kedaluwarsa.
        </p>
      )}
      {host && (
        <p className="break-all font-mono text-[10px] text-muted-foreground/80">{host}</p>
      )}
    </div>
  );
}
