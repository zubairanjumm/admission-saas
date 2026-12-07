import type { NextConfig } from "next";

const configuredBackend = process.env.BACKEND_URL || "http://localhost:8000";
const backendUrl = configuredBackend.startsWith("http")
  ? configuredBackend
  : `https://${configuredBackend}`;

const nextConfig: NextConfig = {
  poweredByHeader: false,
  async rewrites() {
    return [
      {
        source: "/api/v1/:path*",
        destination: `${backendUrl}/api/v1/:path*`,
      },
    ];
  },
};

export default nextConfig;
