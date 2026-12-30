import { bindings, defineConfig, triggers } from "cf/config";
import * as entrypoint from "./worker.js" with { type: "cf-worker" };

export default defineConfig(({ mode }) => ({
  worker: {
    name: mode === "live" ? "dcl-fleet-prod" : "dcl-tracker-staging",
    compatibilityDate: "2026-12-01",
    compatibilityFlags: ["nodejs_compat"],
    entrypoint,
    workersDev: true,
    triggers: mode === "live" ? [
      triggers.fetch({ pattern: "thinkery.tech/*", zone: "thinkery.tech" }),
      triggers.fetch({ pattern: "www.thinkery.tech/*", zone: "thinkery.tech" }),
      triggers.scheduled({ schedule: "*/5 * * * *" })
    ] : [],
    env: {
      ASSETS: bindings.assets(),
      FLEET: bindings.kv(),
      UPLOAD_TOKEN: bindings.secret(),
      CARTO_BASEMAPS_KEY: bindings.secret(),
      ...(mode === "live" ? { FLEET_WATCHDOG_TOKEN: bindings.secret() } : {})
    },
    assets: { runWorkerFirst: mode === "live" ? true : ["/api/*"] }
  }
}));
