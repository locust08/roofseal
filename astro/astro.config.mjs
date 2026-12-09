import { fileURLToPath } from "node:url";
import cloudflare from "@astrojs/cloudflare";
import react from "@astrojs/react";
import { d1, r2 } from "@emdash-cms/cloudflare";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "astro/config";
import emdash from "emdash/astro";

export default defineConfig({
  output: "server",
  adapter: cloudflare(),
  integrations: [
    react(),
    emdash({
      database: d1({ binding: "DB" }),
      storage: r2({ binding: "MEDIA" }),
      plugins: [{ id: "validate-application", version: "1.0.0", entrypoint: fileURLToPath(new URL("./src/plugins/validate-application.ts", import.meta.url)) }],
    }),
  ],
  devToolbar: { enabled: false },
  // The Next.js app's assets, shared rather than duplicated.
  publicDir: "../public",
  // An empty postcss object stops Vite picking up the repository root's PostCSS config.
  vite: { plugins: [tailwindcss()], css: { postcss: {} } },
});
