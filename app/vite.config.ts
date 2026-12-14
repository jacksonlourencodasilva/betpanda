import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import svgr from "vite-plugin-svgr";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  plugins: [react(), svgr()],
  resolve: {
    alias: {
      "@": path.resolve(root, "src"),
      "@utils": path.resolve(root, "src/utils"),
    },
  },
  define: {
    __NANO_OPERATOR__: "undefined",
    global: "globalThis",
  },
  optimizeDeps: {
    esbuildOptions: {
      define: {
        global: "globalThis",
      },
    },
  },
  build: {
    target: "es2020",
    sourcemap: true,
    chunkSizeWarningLimit: 4000,
  },
});
