import { defineConfig, globalIgnores } from "eslint/config";
import tseslint from "typescript-eslint";
import hooks from "eslint-plugin-react-hooks";

export default defineConfig([
  globalIgnores([".next/**", "out/**", "frontend/dist/**", "backend/dist/**", "backend/src/generated/**", "**/coverage/**", "next-env.d.ts"]),
  ...tseslint.configs.recommended,
  {files:["**/*.tsx"], plugins:{"react-hooks":hooks}, rules:{"react-hooks/rules-of-hooks":"error","react-hooks/exhaustive-deps":"error"}},
]);
