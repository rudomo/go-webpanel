import type { NextConfig } from "next";

const apiUrl = process.env.API_BASE_URL ?? "http://localhost:8000";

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
