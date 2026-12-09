import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

// Why: same alias as `paths` in tsconfig.json; Vite reads this one when bundling.
const alias = {
  "@": fileURLToPath(new URL("src", import.meta.url)),
  "@components": fileURLToPath(new URL("components", import.meta.url)),
  "@hooks": fileURLToPath(new URL("hooks", import.meta.url)),
  "@styles": fileURLToPath(new URL("styles", import.meta.url)),
  "@app": fileURLToPath(new URL("app", import.meta.url)),
};

// Why: the Playwright specs run under `playwright test`, not under vitest.
const EXCLUDE = ["**/node_modules/**", "e2e/**", "out/**", ".next/**"];

export default defineConfig({
  resolve: { alias },
  test: {
    exclude: EXCLUDE,
    // Why: TZ and the loopback-only fetch hold for every unit test; the default environment stays node, and a test that needs a DOM names jsdom in its own file.
    setupFiles: ["./vitest.setup.mjs"],
    unstubGlobals: true,
    unstubEnvs: true,
  },
});
