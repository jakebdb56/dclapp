import { setBasePath } from "https://cdn.jsdelivr.net/npm/@shoelace-style/shoelace@2.18.0/dist/utilities/base-path.js";

const SHOELACE_VERSION = "2.18.0";
const SHOELACE_CDN = `https://cdn.jsdelivr.net/npm/@shoelace-style/shoelace@${SHOELACE_VERSION}/cdn`;
const LOAD_TIMEOUT_MS = 12_000;

setBasePath(`${SHOELACE_CDN}/`);

const CDN_COMPONENTS = [
  `${SHOELACE_CDN}/components/icon/icon.js`,
  `${SHOELACE_CDN}/components/alert/alert.js`,
  `${SHOELACE_CDN}/components/badge/badge.js`,
  `${SHOELACE_CDN}/components/button/button.js`,
  `${SHOELACE_CDN}/components/card/card.js`,
  `${SHOELACE_CDN}/components/dialog/dialog.js`,
  `${SHOELACE_CDN}/components/drawer/drawer.js`
];

const REQUIRED_TAGS = ["sl-button", "sl-drawer", "sl-dialog"];

async function loadShoelace() {
  await Promise.all(CDN_COMPONENTS.map((moduleUrl) => import(moduleUrl)));

  const missing = REQUIRED_TAGS.filter((tag) => !customElements.get(tag));
  if (missing.length) {
    throw new Error(`Shoelace components failed to register: ${missing.join(", ")}`);
  }
}

function withTimeout(promise, timeoutMs, message) {
  return Promise.race([
    promise,
    new Promise((_, reject) => {
      window.setTimeout(() => reject(new Error(message)), timeoutMs);
    })
  ]);
}

export const shoelaceReady = withTimeout(
  loadShoelace(),
  LOAD_TIMEOUT_MS,
  `Shoelace did not load within ${LOAD_TIMEOUT_MS}ms`
);
