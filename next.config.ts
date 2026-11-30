import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: {
    turbopackFileSystemCacheForDev: true,
  },
  // Логирование fetch-запросов в терминале next dev (полные URL).
  logging: {
    fetches: {
      fullUrl: true,
    },
  },
  cacheComponents: true,

};

export default nextConfig;
