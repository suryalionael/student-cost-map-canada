import { configDefaults, defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    // The Azure source watcher has its own package and test suite under azure/source-watcher.
    exclude: [...configDefaults.exclude, "azure/**"],
  },
});
