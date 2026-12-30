import { collectDisneySnapshot } from "./disney-cruise-data.js";
import { collectDisneyPorts } from "./disney-ports.js";
import { verifyFleetReadback } from "./fleet-readback.js";

const endpoint = new URL(process.env.FLEET_URL);
if (endpoint.protocol !== "https:" && endpoint.hostname !== "127.0.0.1") {
  throw new Error("Fleet uploads require HTTPS");
}
if (!process.env.UPLOAD_TOKEN) throw new Error("Missing upload token");

const [fleet, ports] = await Promise.all([
  collectDisneySnapshot({ timeoutMs: 9000 }),
  collectDisneyPorts({ timeoutMs: 5000 })
]);
fleet.ports = ports;
const positions = fleet.ships.filter(ship => Number.isFinite(ship.latitude) && Number.isFinite(ship.longitude)).length;
if (!positions) throw new Error("No positions collected. Keeping previous snapshot.");
console.log(`Collected ${positions} of ${fleet.ships.length} positions.`);
const response = await fetch(endpoint, {
  method: "PUT",
  redirect: "error",
  headers: { Authorization: `Bearer ${process.env.UPLOAD_TOKEN}`, "Content-Type": "application/json" },
  body: JSON.stringify(fleet),
  signal: AbortSignal.timeout(15000)
});
if (!response.ok) throw new Error(`Fleet upload failed: HTTP ${response.status}`);
const uploaded = await response.json();
console.log(uploaded);
if (process.env.FLEET_READBACK_URL) {
  const verified = await verifyFleetReadback(process.env.FLEET_READBACK_URL, uploaded.updated);
  console.log("Verified public fleet timestamp:", verified);
}
