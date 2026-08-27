import type { NextConfig } from "next";

const apiUrl = process.env.API_BASE_URL ?? "http://localhost:8000";

const nextConfig: NextConfig = {
  // Proxy API calls dari client ke backend — mencegah CORS karena browser
  // hanya berbicara ke localhost, lalu Next.js server meneruskan ke backend.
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
