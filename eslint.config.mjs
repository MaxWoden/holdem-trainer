import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";
import tseslint from "typescript-eslint";

export default defineConfig([
  globalIgnores([".next/**", "out/**", "build/**", "next-env.d.ts",
    "backend/dist/**", "backend/src/generated/**", "**/coverage/**"]),
  {
    files: ["**/*.{js,jsx,ts,tsx,mjs,mts,cjs,cts}"],
    ignores: ["backend/**"],
    extends: [...nextVitals, ...nextTs],
  },
  {
    files: ["backend/**/*.ts"],
    extends: tseslint.configs.recommended,
  },
]);
