import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: {
    turbopackFileSystemCacheForDev: true,
  },
  // Логирование fetch-запросов в терминале next dev — нужно, чтобы
  // увидеть, сколько раз реально ушёл сетевой запрос за один рендер
  // (дедупликация должна схлопнуть повторные fetch в один лог).
  // ПРОВЕРЬ этот ключ по node_modules/next/dist/docs/01-app/03-api-reference/05-config/01-next-config-js/logging.md —
  // я не смог прочитать этот файл сам (ограничение инструмента на
  // глубину вложенности папок), а в этой версии Next возможны
  // breaking changes.
  logging: {
    fetches: {
      fullUrl: true,
    },
  },
};

export default nextConfig;
