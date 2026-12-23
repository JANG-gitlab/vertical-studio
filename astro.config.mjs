import { defineConfig } from "astro/config";

const { BASE_PATH, SITE_URL, VERCEL_PROJECT_PRODUCTION_URL } = process.env;

export default defineConfig({
  site: SITE_URL ?? (VERCEL_PROJECT_PRODUCTION_URL && `https://${VERCEL_PROJECT_PRODUCTION_URL}`),
  base: BASE_PATH,
  i18n: {
    defaultLocale: "en",
    locales: ["en", "fr"],
  },
  devToolbar: { enabled: false },
});
