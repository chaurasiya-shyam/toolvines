import { defineConfig } from "vite";
import { resolve } from "node:path";
export default defineConfig({
  base: "./",
  css: { postcss: { plugins: [] } },
  server: { fs: { allow: [resolve(import.meta.dirname, "../..")] } },
  build: { target: "es2022", sourcemap: false },
  test: { exclude: ["**/node_modules/**", "**/android/**"] },
});
