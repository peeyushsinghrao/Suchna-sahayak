import { defineConfig, type Plugin, type UserConfig } from "vite";
import react from "@vitejs/plugin-react";
import path from "node:path";
import fs from "node:fs";

// Optional: PORT (dev server) and BASE_PATH (when hosted under a sub-path).
const port = Number(process.env.PORT ?? 5173);
if (!Number.isInteger(port) || port <= 0) {
  throw new Error(`Invalid PORT value: "${process.env.PORT}"`);
}
const basePath = process.env.BASE_PATH ?? "/";

/**
 * Emits `sw.js` with a precache list of every file in the build, so the app
 * (including the lazily loaded PDF/Excel code and fonts) works offline after
 * the first visit. The cache name changes whenever the build output changes.
 */
function serviceWorker(): Plugin {
  return {
    name: "soochna-service-worker",
    apply: "build",
    generateBundle(_options, bundle) {
      // .woff duplicates are skipped: every browser with service workers uses .woff2.
      const files = Object.keys(bundle).filter((f) => !f.endsWith(".map") && !f.endsWith(".woff"));
      const assets = [...new Set(["", "index.html", "manifest.json", "favicon.svg", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png", ...files])];
      const version = hash(files.sort().join("|"));
      const template = fs.readFileSync(path.resolve(import.meta.dirname, "src/sw-template.js"), "utf8");
      this.emitFile({
        type: "asset",
        fileName: "sw.js",
        source: template
          .replace("__CACHE_VERSION__", version)
          .replace("__PRECACHE__", JSON.stringify(assets)),
      });
    },
  };
}

function hash(input: string): string {
  let h = 5381;
  for (let i = 0; i < input.length; i++) h = ((h << 5) + h + input.charCodeAt(i)) | 0;
  return (h >>> 0).toString(36);
}

export default defineConfig((): UserConfig => ({
  base: basePath,
  plugins: [
    react(),
    serviceWorker(),
  ],
  resolve: {
    alias: { "@": path.resolve(import.meta.dirname, "src") },
    dedupe: ["react", "react-dom"],
  },
  root: path.resolve(import.meta.dirname),
  build: {
    outDir: path.resolve(import.meta.dirname, "dist"),
    emptyOutDir: true,
    chunkSizeWarningLimit: 900,
  },
  server: {
    port,
    strictPort: true,
    host: "0.0.0.0",
    allowedHosts: true,
    fs: { strict: true },
  },
  preview: { port, host: "0.0.0.0", allowedHosts: true },
}));
