import type { NextConfig } from "next";

const DEFAULT_API_URL = "http://localhost:8000";

/**
 * Backend yang ditembak proxy bawaan panel.
 *
 * ⚠️ Nilai ini **ter-bake ke dalam image** saat `next build`. Menyalin
 * destination rewrite inilah yang membuat `API_BASE_URL` tidak bisa diubah
 * lewat environment di server — penggantian backend berarti membangun ulang
 * image (lihat `docs/DEPLOY.md`).
 *
 * Kegagalan di sini dulu muncul sebagai `Invalid rewrite found` — galat
 * Next.js tanpa penjelasan, muncul ~1 menit setelah build dimulai, dan
 * tidak menyebut variabel yang salah. Pengguna pasti salah membaca sebagai
 * masalah Next.js, jadi periksa di sini sekarang.
 */
function resolveApiUrl(): string {
  const raw = process.env.API_BASE_URL?.trim();

  // Tidak di-set = pengembangan lokal. Bawaan warisan, bukan default produksi.
  if (!raw) return DEFAULT_API_URL;

  let parsed: URL;
  try {
    parsed = new URL(raw);
  } catch {
    throw new Error(
      `API_BASE_URL tidak valid: ${JSON.stringify(raw)}\n` +
        `Nilai ini harus URL absolut lengkap, contoh:\n` +
        `  https://nawasara.ponorogo.go.id\n` +
        `Skema wajib ada — "nawasara.ponorogo.go.id" tanpa "https://" akan\n` +
        `menggagalkan build dengan pesan Next.js yang tidak jelas.`,
    );
  }

  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    throw new Error(
      `API_BASE_URL memakai skema "${parsed.protocol}" yang tidak didukung: ${JSON.stringify(raw)}\n` +
        `Hanya "http://" dan "https://" yang diterima.`,
    );
  }

  // Buang garis miring di akhir supaya destination tidak menjadi `//api/...`.
  return `${parsed.origin}${parsed.pathname.replace(/\/+$/, "")}`;
}

const apiUrl = resolveApiUrl();

const nextConfig: NextConfig = {
  // Emit `.next/standalone` — image produksi minimal (tanpa node_modules penuh).
  // Server.js hasil standalone yang dipakai di Dockerfile.
  output: "standalone",

  // Proxy API calls dari client ke backend — mencegah CORS karena browser
  // hanya berbicara ke localhost, lalu Next.js server meneruskan ke backend.
  //
  // ⚠️ Destination dibaca saat `next build` dan ter-bake ke output. Ganti
  // backend URL = wajib rebuild image, bukan sekadar ubah env saat runtime.
  async rewrites() {
    return [
      {
        source: "/api/v1/staff/aspirations/:path*",
        destination: `${apiUrl}/api/v1/staff/aspirations/:path*`,
      },
    ];
  },
};

export default nextConfig;
