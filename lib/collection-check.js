import { collectDisneySnapshot } from "./disney-cruise-data.js";
import { collectDisneyPorts } from "./disney-ports.js";

async function checkCollection() {
  const start = Date.now();
  const { ships, connection } = await collectDisneySnapshot({ timeoutMs: 9000 });
  const positionsMs = Date.now() - start;
  const ports = await collectDisneyPorts({ timeoutMs: 5000 });
  return {
    positionsMs,
    elapsedMs: Date.now() - start,
    status: connection.status,
    error: connection.lastError,
    portsIncludingFallback: ports.length,
    ships: ships.map(ship => ({
      name: ship.name,
      position: Number.isFinite(ship.latitude) && Math.abs(ship.latitude) <= 90 &&
        Number.isFinite(ship.longitude) && Math.abs(ship.longitude) <= 180,
      source: ship.sourceMessageType,
      lastSeen: ship.lastSeen,
      destination: Boolean(ship.destination),
    }))
  };
}

const result = await checkCollection();
console.table(result.ships);
const positions = result.ships.filter(ship => ship.position).length;
console.log(`Positions: ${positions}/${result.ships.length} in ${result.positionsMs} ms`);
console.log(`Ports including fallback: ${result.portsIncludingFallback}`);
if (result.error) console.error(result.error);
if (!positions || positions !== result.ships.length) process.exitCode = 1;
