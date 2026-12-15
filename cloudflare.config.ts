import { bindings, defineConfig } from "cf/config";
import * as entrypoint from "./worker.js" with { type: "cf-worker" };

export default defineConfig(({ mode }) => ({
  worker: {
    name: mode === "live" ? "dcl-fleet-prod" : "dcl-tracker-staging",
    compatibilityDate: "2026-12-01",
    compatibilityFlags: ["nodejs_compat"],
    entrypoint,
    env: {
      FLEET: bindings.kv(),
      UPLOAD_TOKEN: bindings.secret(),
      CARTO_BASEMAPS_KEY: bindings.secret()
    },
    assets: { runWorkerFirst: ["/api/*"] }
  }
}));
