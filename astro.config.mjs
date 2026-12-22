import { defineConfig } from "astro/config";

export default defineConfig({
  // Script and styles go inside each page. Vercel lets browsers keep separate build files for a year,
  // even a 404 returned mid-deploy, which left a browser without the calculator script.
  build: { inlineStylesheets: "always" },
  vite: { build: { assetsInlineLimit: 200_000 } },
  site: "https://student-cost-map-canada.vercel.app",
  output: "static",
});
