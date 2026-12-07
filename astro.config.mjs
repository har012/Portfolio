import { defineConfig } from "astro/config";
import react from "@astrojs/react";
import sitemap from "@astrojs/sitemap";
import { loadEnv } from "vite";
const env = loadEnv(process.env.NODE_ENV || "production", process.cwd(), "");
const site = env.SITE_URL || env.CF_PAGES_URL || "http://localhost:4321";
export default defineConfig({
  site,
  integrations: [
    react(), sitemap(),
    {
      name: "isolate-dev-dependencies",
      hooks: {
        "astro:config:setup": ({ command, updateConfig }) => {
          if (command === "dev") updateConfig({ vite: { cacheDir: "node_modules/.vite-dev" } });
        },
      },
    },
  ],
  vite: { optimizeDeps: { exclude: ["three"] } },
  output: "static",
  build: { inlineStylesheets: "always" },
  devToolbar: { enabled: false },
});
