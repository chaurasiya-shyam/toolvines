import { defineConfig } from "vite";
import { resolve } from "node:path";
const here = import.meta.dirname;
const local = (name) => resolve(here, "node_modules", name);
export default defineConfig({
  base: "./",
  css: { postcss: { plugins: [] } },
  resolve: {
    alias: {
      // The shared code in /lib uses the exact versions locked for this app.
      "docx-preview": local("docx-preview"),
      docx: local("docx"),
      jspdf: local("jspdf"),
      jszip: local("jszip"),
      // jsPDF can load these for features the app does not use.
      html2canvas: resolve(here, "src/core/empty.js"),
      dompurify: resolve(here, "src/core/empty.js"),
      canvg: resolve(here, "src/core/empty.js"),
    },
  },
  server: { fs: { allow: [resolve(here, "../..")] } },
  build: { target: "es2022", sourcemap: false },
  test: { exclude: ["**/node_modules/**", "**/android/**"] },
});
