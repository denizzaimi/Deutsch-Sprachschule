import { defineConfig } from "astro/config";
import cloudflare from "@astrojs/cloudflare";

export default defineConfig({
  output: "server",
  adapter: cloudflare(),
  i18n: {
    defaultLocale: "en",
    locales: ["en", "sq", "mk", "de"],
    routing: { prefixDefaultLocale: false },
  },
  security: { checkOrigin: true },
});
