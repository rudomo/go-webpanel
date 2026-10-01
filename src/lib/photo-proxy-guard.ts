/**
 * Penjaga untuk proxy foto bukti (`/api/photos`).
 *
 * 📌 Dipisah dari route handler supaya bisa diuji tanpa sesi — logika ini
 * menentukan apakah panel boleh dipakai menarik berkas dari jaringan internal,
 * jadi "kelihatan benar" saja tidak cukup.
 *
 * ⚠️ Aturan utamanya: daftar host yang diizinkan **wajib diisi**. Kosong berarti
 * route menolak semua permintaan, bukan berarti "izinkan semua". Arahkan
 * kesalahan ini ke lubang SSRF: tanpa itu, siapa pun yang bisa menjangkau
 * panel dapat memakainya untuk menjangkau Metadata Service AWS, alamat
 * loopback, atau jaringan internal server.
 */

/** Hasil pemeriksaan: `null` berarti boleh, selain itu berarti alasannya. */
export type PhotoUrlRejection = { status: number; message: string } | null;

/**
 * Host yang ditolak apa pun, meski tercantum di allowlist.
 *
 * Penolakan berlaku ke alamat yang tidak bisa diardown secara wajar lewat
 * allowlist, dan ke alamat privat yang biasanya menjadi target SSRF.
 */
const BLOCKED_HOST_PATTERNS: RegExp[] = [
  /^localhost$/i,
  /^127\./,
  /^0\./,
  /^10\./,
  /^192\.168\./,
  /^172\.(1[6-9]|2\d|3[01])\./,
  /^169\.254\./,
  /^\[?::1\]?$/,
  /^\[?f[cd][0-9a-f]{2}:/i,
  /^\[?fe80:/i,
];

export function isBlockedHost(hostname: string): boolean {
  const host = hostname.toLowerCase().replace(/^\[|\]$/g, '');
  return BLOCKED_HOST_PATTERNS.some((re) => re.test(host));
}

/**
 * Host yang boleh dilalui, dibaca dari `PHOTO_PROXY_HOSTS`.
 *
 * Kosong atau tidak diset = **tidak ada** host yang diizinkan.
 */
export function allowedPhotoHosts(raw: string | undefined): Set<string> {
  if (!raw) return new Set();
  return new Set(
    raw
      .split(',')
      .map((h) => h.trim().toLowerCase())
      .filter(Boolean),
  );
}

/**
 * Periksa satu URL foto.
 *
 * Mengembalikan URL yang sudah dinormalkan bila aman, atau alasan penolakan
 * bila tidak. `allowed` boleh diisi ulang di antara lompatan redirect.
 */
export function validatePhotoUrl(
  raw: string | null,
  allowed: Set<string>,
): { ok: true; url: URL } | { ok: false; status: number; message: string } {
  if (!raw) {
    return { ok: false, status: 400, message: 'Parameter "url" wajib diisi.' };
  }

  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    return { ok: false, status: 400, message: 'URL tidak valid.' };
  }

  if (url.protocol !== 'http:' && url.protocol !== 'https:') {
    return { ok: false, status: 400, message: 'Hanya http dan https yang diizinkan.' };
  }

  if (allowed.size === 0) {
    return {
      ok: false,
      status: 503,
      message: 'Proxy foto belum dikonfigurasi pada server ini.',
    };
  }

  // Allowlist diperiksa lebih dulu: pesan "tidak diizinkan" lebih berguna bagi
  // operator daripada "ditolak" yang menyiratkan host internal.
  if (!allowed.has(url.host.toLowerCase())) {
    return {
      ok: false,
      status: 403,
      message: 'Host foto tidak diizinkan oleh server ini.',
    };
  }

  if (isBlockedHost(url.hostname)) {
    return { ok: false, status: 403, message: 'Host foto ditolak.' };
  }

  return { ok: true, url };
}
