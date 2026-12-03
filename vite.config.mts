import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";

const repository = fileURLToPath(new URL(".", import.meta.url));

export default defineConfig({
  root: "frontend",
  publicDir: "../public",
  server: {
    proxy: { "/api": { target: process.env.NEST_API_URL || "http://127.0.0.1:3001", rewrite: path => path.replace(/^\/api/, "") } },
  },
  resolve: { alias: { "@": repository } },
  css: { postcss: repository },
});
