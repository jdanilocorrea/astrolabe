import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

function resolveManualChunk(id: string): string | undefined {
  if (!id.includes("node_modules")) return undefined;

  if (
    id.includes("/react/") ||
    id.includes("/react-dom/") ||
    id.includes("/scheduler/") ||
    id.includes("/zustand/")
  ) {
    return "react-vendor";
  }

  if (
    id.includes("/@react-three/") ||
    id.includes("/three-stdlib/") ||
    id.includes("/camera-controls/")
  ) {
    return "r3f-vendor";
  }

  if (id.includes("/three/")) {
    return "three-core";
  }

  if (
    id.includes("/react-markdown/") ||
    id.includes("/remark-") ||
    id.includes("/rehype-") ||
    id.includes("/unified/") ||
    id.includes("/micromark") ||
    id.includes("/mdast-") ||
    id.includes("/hast-")
  ) {
    return "markdown-vendor";
  }

  return undefined;
}

export default defineConfig({
  base: "./",
  plugins: [react(), tailwindcss()],
  build: {
    // three-core minificado pesa ~690 kB (~177 kB gzip), limite ajustado com margem controlada
    chunkSizeWarningLimit: 750,
    rollupOptions: {
      output: {
        manualChunks: resolveManualChunk,
      },
    },
  },
  server: {
    host: "127.0.0.1",
    port: 5173,
    proxy: {
      "/api": {
        target: "http://127.0.0.1:8081",
        changeOrigin: true,
      },
    },
  },
});
