import { defineConfig } from "astro/config";

export default defineConfig({
  // Vercel marks everything under /_astro as cacheable for a year, even a 404 served mid-deploy,
  // which left browsers without the script. Files outside it are rechecked on each visit.
  build: { assets: "assets" },
  site: "https://student-cost-map-canada.vercel.app",
  output: "static",
});
