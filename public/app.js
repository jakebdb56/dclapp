import { shoelaceReady } from "./shoelace-setup.js";

try {
  await shoelaceReady;
} catch (error) {
  console.error("Shoelace failed to load; continuing with base UI.", error);
}

const shipList = document.querySelector("#ship-list");
const fleetSummary = document.querySelector("#fleet-summary");
const feedStatus = document.querySelector("#feed-status");
const feedUpdated = document.querySelector("#feed-updated");
const fleetDrawer = document.querySelector("#fleet-drawer");
const fleetToggle = document.querySelector("#fleet-toggle");
const fleetLegendShips = document.querySelector("#fleet-legend-ships");
const mapToolbar = document.querySelector(".map-toolbar");
const viewAllButton = document.querySelector("#view-all");
const regionMoreMenu = document.querySelector("#region-more");
const mapLayersMenu = document.querySelector("#map-layers");
const colorSchemeToggle = document.querySelector("#color-scheme-toggle");
const sailingOverlay = document.querySelector("#sailing-overlay");
const layerToggleInputs = Array.from(document.querySelectorAll("[data-layer]"));
const regionButtons = Array.from(document.querySelectorAll("[data-region]"));
const toggleButtons = Array.from(document.querySelectorAll(".toggle-button"));
const panels = Array.from(document.querySelectorAll("[data-view]"));
const aboutOpen = document.querySelector("#about-open");
const aboutDialog = document.querySelector("#about-dialog");
const POLL_INTERVAL_MS = 60000;
const COLD_START_RETRY_MS = 15000;
const SNAPSHOT_STORAGE_KEY = "dcl-tracker-snapshot";
const TRAIL_STORAGE_KEY = "dcl-tracker-trails";
const COLOR_SCHEME_STORAGE_KEY = "dcl-tracker-color-scheme";
const LEGACY_MAP_THEME_STORAGE_KEY = "dcl-tracker-map-theme";
const VALID_COLOR_SCHEMES = new Set(["light", "dark"]);
const TRAIL_MAX_POINTS = 48;
const TRAIL_MIN_DISTANCE_DEGREES = 0.002;
const MAP_TILE_THEMES = {
  light: {
    url: "https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png",
    label: "Day map"
  },
  dark: {
    url: "https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png",
    label: "Night map"
  }
};
const SHIP_MARKER_SIZE = [48, 34];
const PARK_MARKER_SIZE = [38, 46];
const WATER_WAVE_MARKER_SIZE = [44, 26];
const MARKER_SLIDE_MS = 900;
const ROUTE_GEODESIC_SEGMENTS = 16;
const ROUTE_GEODESIC_MIN_LEG_DEGREES = 0.12;
const WATER_WAVE_MIN_ZOOM = 5;
const WATER_WAVE_FULL_ZOOM = 7;
const reducedMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
const DISNEY_SHIP_FLEET_ORDER = new Map([
  ["308516000", 1],
  ["308457000", 2],
  ["311042900", 3],
  ["311058700", 4],
  ["311001098", 5],
  ["311001221", 6],
  ["311001540", 7],
  ["311000934", 8]
]);
const DISNEY_SHIP_OFFICIAL_URLS = new Map([
  ["308516000", "https://disneycruise.disney.go.com/ships/magic/"],
  ["308457000", "https://disneycruise.disney.go.com/ships/wonder/"],
  ["311042900", "https://disneycruise.disney.go.com/ships/dream/"],
  ["311058700", "https://disneycruise.disney.go.com/ships/fantasy/"],
  ["311001098", "https://disneycruise.disney.go.com/ships/wish/"],
  ["311001221", "https://disneycruise.disney.go.com/ships/treasure/"],
  ["311001540", "https://disneycruise.disney.go.com/ships/destiny/"],
  ["311000934", "https://disneycruise.disney.go.com/ships/adventure/"]
]);
const DISNEY_SHIP_FALLBACK_PORTS = new Map([
  ["308516000", "SAN DIEGO"],
  ["308457000", "SAN DIEGO"],
  ["311042900", "FORT LAUDERDALE"],
  ["311058700", "PORT CANAVERAL"],
  ["311001098", "PORT CANAVERAL"],
  ["311001221", "PORT CANAVERAL"],
  ["311001540", "FORT LAUDERDALE"],
  ["311000934", "SINGAPORE"]
]);
const DISNEY_SHIP_STYLES = new Map([
  ["308516000", { code: "DM", hull: "#1a5f8f", keel: "#0b2b55", name: "Magic" }],
  ["308457000", { code: "DW", hull: "#6b3fa0", keel: "#3e2568", name: "Wonder" }],
  ["311042900", { code: "DD", hull: "#1f6b8c", keel: "#123d73", name: "Dream" }],
  ["311058700", { code: "DF", hull: "#8c3d6d", keel: "#5c2448", name: "Fantasy" }],
  ["311001098", { code: "WW", hull: "#2a6f4f", keel: "#174530", name: "Wish" }],
  ["311001221", { code: "WT", hull: "#7b4b1f", keel: "#4f2f12", name: "Treasure" }],
  ["311001540", { code: "WD", hull: "#3d5a9f", keel: "#243766", name: "Destiny" }],
  ["311000934", { code: "DA", hull: "#b83232", keel: "#7b251f", name: "Adventure" }]
]);
const DEFAULT_SHIP_STYLE = {
  code: "DC",
  hull: "#123d73",
  keel: "#0b2b55",
  name: "Ship"
};
const REGION_BOUNDS = {
  bahamas: [
    [22, -80.5],
    [28.7, -72.5]
  ],
  caribbean: [
    [9, -90],
    [28, -58]
  ],
  europe: [
    [34, -13],
    [72, 32]
  ],
  alaska: [
    [47, -146],
    [61, -119]
  ],
  bermudaCanada: [
    [31, -82],
    [51, -52]
  ],
  mexicoPacific: [
    [14, -124],
    [34, -93]
  ],
  panamaCanal: [
    [5, -121],
    [28, -74]
  ],
  transatlantic: [
    [24, -85],
    [56, 15]
  ],
  pacificCoast: [
    [29, -132],
    [51, -115]
  ],
  hawaii: [
    [18, -161],
    [23, -154]
  ],
  southPacific: [
    [-35, 140],
    [23, 205]
  ],
  australiaNewZealand: [
    [-48, 110],
    [-9, 180]
  ],
  singapore: [
    [-2, 100],
    [4, 107]
  ]
};
const VALID_URL_REGION_KEYS = new Set([...Object.keys(REGION_BOUNDS), "parks"]);
const DISNEY_PARKS = [
  {
    id: "magic-kingdom",
    name: "Magic Kingdom",
    resort: "Walt Disney World Resort",
    location: "Lake Buena Vista, Florida",
    latitude: 28.4177,
    longitude: -81.5812,
    initials: "MK"
  },
  {
    id: "epcot",
    name: "EPCOT",
    resort: "Walt Disney World Resort",
    location: "Lake Buena Vista, Florida",
    latitude: 28.3747,
    longitude: -81.5494,
    initials: "EP"
  },
  {
    id: "hollywood-studios",
    name: "Disney's Hollywood Studios",
    resort: "Walt Disney World Resort",
    location: "Lake Buena Vista, Florida",
    latitude: 28.3575,
    longitude: -81.5583,
    initials: "HS"
  },
  {
    id: "animal-kingdom",
    name: "Disney's Animal Kingdom",
    resort: "Walt Disney World Resort",
    location: "Lake Buena Vista, Florida",
    latitude: 28.3554,
    longitude: -81.5906,
    initials: "AK"
  },
  {
    id: "disneyland",
    name: "Disneyland Park",
    resort: "Disneyland Resort",
    location: "Anaheim, California",
    latitude: 33.8121,
    longitude: -117.919,
    initials: "DL"
  },
  {
    id: "california-adventure",
    name: "Disney California Adventure Park",
    resort: "Disneyland Resort",
    location: "Anaheim, California",
    latitude: 33.8061,
    longitude: -117.919,
    initials: "CA"
  },
  {
    id: "tokyo-disneyland",
    name: "Tokyo Disneyland",
    resort: "Tokyo Disney Resort",
    location: "Urayasu, Japan",
    latitude: 35.6329,
    longitude: 139.8804,
    initials: "TD"
  },
  {
    id: "tokyo-disneysea",
    name: "Tokyo DisneySea",
    resort: "Tokyo Disney Resort",
    location: "Urayasu, Japan",
    latitude: 35.6267,
    longitude: 139.8851,
    initials: "DS"
  },
  {
    id: "disneyland-paris",
    name: "Disneyland Park",
    resort: "Disneyland Paris",
    location: "Chessy, France",
    latitude: 48.8722,
    longitude: 2.7758,
    initials: "DP"
  },
  {
    id: "disney-adventure-world",
    name: "Disney Adventure World",
    resort: "Disneyland Paris",
    location: "Chessy, France",
    latitude: 48.8674,
    longitude: 2.7794,
    initials: "AW"
  },
  {
    id: "hong-kong-disneyland",
    name: "Hong Kong Disneyland",
    resort: "Hong Kong Disneyland Resort",
    location: "Lantau Island, Hong Kong",
    latitude: 22.3129,
    longitude: 114.0413,
    initials: "HK"
  },
  {
    id: "shanghai-disneyland",
    name: "Shanghai Disneyland",
    resort: "Shanghai Disney Resort",
    location: "Pudong, Shanghai",
    latitude: 31.144,
    longitude: 121.657,
    initials: "SH"
  }
];
const PORT_COORDINATES = new Map(
  [
    [["PORT CANAVERAL", "CAPE CANAVERAL"], [28.4104, -80.6188]],
    [["FORT LAUDERDALE", "PORT EVERGLADES", "EVERGLADES"], [26.0916, -80.1219]],
    [["MIAMI"], [25.7781, -80.1794]],
    [["NASSAU"], [25.0781, -77.3412]],
    [["CASTAWAY CAY", "GORDA CAY"], [26.0842, -77.5331]],
    [["LOOKOUT CAY", "LIGHTHOUSE POINT", "ELEUTHERA"], [24.6193, -76.1636]],
    [["COZUMEL"], [20.5128, -86.9499]],
    [["GEORGE TOWN", "GRAND CAYMAN"], [19.2866, -81.3744]],
    [["FALMOUTH"], [18.491, -77.655]],
    [["TORTOLA", "ROAD TOWN"], [18.4241, -64.6185]],
    [["ST THOMAS", "SAINT THOMAS", "CHARLOTTE AMALIE"], [18.3358, -64.9307]],
    [["SAN JUAN"], [18.4602, -66.1057]],
    [["ST MAARTEN", "SAINT MAARTEN", "PHILIPSBURG"], [18.024, -63.0458]],
    [["KEY WEST"], [24.5551, -81.78]],
    [["NEW ORLEANS"], [29.9511, -90.063]],
    [["GALVESTON"], [29.3102, -94.7937]],
    [["VANCOUVER"], [49.2897, -123.1119]],
    [["VICTORIA"], [48.4213, -123.3721]],
    [["KETCHIKAN"], [55.3422, -131.6461]],
    [["JUNEAU"], [58.2985, -134.414]],
    [["SKAGWAY"], [59.4504, -135.3269]],
    [["ICY STRAIT POINT", "HOONAH"], [58.1283, -135.4611]],
    [["SITKA"], [57.0516, -135.3376]],
    [["SOUTHAMPTON"], [50.9008, -1.4136]],
    [["BARCELONA"], [41.3525, 2.1586]],
    [["CIVITAVECCHIA", "ROME"], [42.093, 11.791]],
    [["NAPLES", "NAPOLI"], [40.8407, 14.2676]],
    [["LIVORNO"], [43.551, 10.3017]],
    [["MARSEILLE"], [43.3032, 5.3616]],
    [["GENOA", "GENOVA"], [44.4097, 8.916]],
    [["PIRAEUS", "ATHENS"], [37.9445, 23.6408]],
    [["MYKONOS"], [37.4655, 25.3286]],
    [["SANTORINI", "THIRA"], [36.4166, 25.4324]],
    [["SINGAPORE"], [1.2644, 103.8207]]
  ].flatMap(([aliases, coordinate]) => aliases.map((alias) => [alias, coordinate]))
);
const SEA_ROUTE_WAYPOINTS = new Map(
  [
    [
      ["PORT CANAVERAL", "CAPE CANAVERAL"],
      [
        [24.35, -82.75],
        [24.32, -80.2],
        [26.2, -79.4],
        [27.8, -79.55],
        [28.28, -80.22]
      ]
    ],
    [
      ["FORT LAUDERDALE", "PORT EVERGLADES", "EVERGLADES", "MIAMI"],
      [
        [24.35, -82.75],
        [24.32, -80.2],
        [25.45, -79.82],
        [26.05, -79.95]
      ]
    ],
    [
      ["NASSAU"],
      [
        [27.8, -79.55],
        [26.55, -78.65],
        [25.28, -77.55]
      ]
    ],
    [
      ["CASTAWAY CAY", "GORDA CAY"],
      [
        [27.8, -79.55],
        [26.85, -78.3],
        [26.25, -77.75]
      ]
    ],
    [
      ["LOOKOUT CAY", "LIGHTHOUSE POINT", "ELEUTHERA"],
      [
        [26.55, -78.65],
        [25.45, -77.25],
        [24.75, -76.35]
      ]
    ],
    [
      ["COZUMEL"],
      [
        [27.8, -79.55],
        [26.2, -79.4],
        [24.32, -80.2],
        [24.35, -82.75],
        [22.6, -85.85],
        [20.75, -86.75]
      ]
    ],
    [
      ["GEORGE TOWN", "GRAND CAYMAN"],
      [
        [27.8, -79.55],
        [26.2, -79.4],
        [24.32, -80.2],
        [24.35, -82.75],
        [22.2, -84.6],
        [19.6, -81.55]
      ]
    ],
    [
      ["FALMOUTH"],
      [
        [27.8, -79.55],
        [26.2, -79.4],
        [24.32, -80.2],
        [24.35, -82.75],
        [22.2, -84.6],
        [19.6, -81.55],
        [18.7, -78.4]
      ]
    ],
    [
      ["TORTOLA", "ROAD TOWN", "ST THOMAS", "SAINT THOMAS", "CHARLOTTE AMALIE"],
      [
        [25.45, -77.25],
        [23.8, -74.8],
        [21.1, -70.2],
        [18.8, -65.4]
      ]
    ],
    [
      ["SAN JUAN", "ST MAARTEN", "SAINT MAARTEN", "PHILIPSBURG"],
      [
        [25.45, -77.25],
        [23.8, -74.8],
        [21.1, -70.2],
        [18.7, -66.5]
      ]
    ],
    [
      ["KEY WEST"],
      [
        [24.35, -82.75],
        [24.45, -81.95]
      ]
    ],
    [
      ["GALVESTON"],
      [
        [25.45, -79.82],
        [24.32, -80.2],
        [24.35, -82.75],
        [25.2, -87.5],
        [27.0, -92.0],
        [28.85, -94.45]
      ]
    ],
    [
      ["NEW ORLEANS"],
      [
        [25.45, -79.82],
        [24.32, -80.2],
        [24.35, -82.75],
        [25.2, -87.5],
        [28.45, -89.0],
        [29.1, -89.25]
      ]
    ],
    [
      ["VANCOUVER", "VICTORIA", "KETCHIKAN", "JUNEAU", "SKAGWAY", "ICY STRAIT POINT", "HOONAH", "SITKA"],
      [
        [48.35, -124.5],
        [50.2, -128.2],
        [52.6, -131.4],
        [55.2, -134.0],
        [57.35, -136.1]
      ]
    ],
    [
      ["SOUTHAMPTON"],
      [
        [49.5, -5.4],
        [50.0, -3.2],
        [50.35, -1.7]
      ]
    ],
    [
      ["BARCELONA", "MARSEILLE", "GENOA", "GENOVA", "LIVORNO", "CIVITAVECCHIA", "ROME", "NAPLES", "NAPOLI"],
      [
        [41.0, 3.0],
        [41.6, 6.0],
        [42.4, 8.5],
        [42.5, 10.2],
        [41.7, 12.1],
        [40.9, 13.7]
      ]
    ],
    [
      ["PIRAEUS", "ATHENS", "MYKONOS", "SANTORINI", "THIRA"],
      [
        [38.5, 18.2],
        [37.0, 21.2],
        [37.2, 23.6],
        [37.0, 25.1]
      ]
    ],
    [
      ["SINGAPORE"],
      [
        [1.1, 104.2],
        [1.2, 103.9]
      ]
    ]
  ].flatMap(([aliases, waypoints]) => aliases.map((alias) => [alias, waypoints]))
);
const WATER_WAVE_POINTS = [
  [26.1, -78.7],
  [24.6, -76.2],
  [21.7, -82.6],
  [18.7, -67.2],
  [14.7, -73.5],
  [24.2, -88.6],
  [33.8, -69.3],
  [42.4, -55.8],
  [49.6, -131.9],
  [56.2, -138.6],
  [32.2, -121.4],
  [21.2, -157.8],
  [34.2, -10.2],
  [41.4, 4.9],
  [37.2, 18.3],
  [-22.4, 161.8],
  [-34.8, 153.2],
  [1.4, 105.1]
];

const map = L.map("map", {
  zoomControl: true,
  worldCopyJump: true
}).setView([25.7617, -80.1918], 3);

map.createPane("waterDecorPane");
map.getPane("waterDecorPane").style.zIndex = 350;
map.getPane("waterDecorPane").style.pointerEvents = "none";

const tileAttribution =
  '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>, &copy; <a href="https://carto.com/attributions">CARTO</a>';
let currentMapTheme = "light";
let baseTileLayer = L.tileLayer(MAP_TILE_THEMES.light.url, {
  maxZoom: 20,
  subdomains: "abcd",
  attribution: tileAttribution
}).addTo(map);

const shipMarkersLayer = L.markerClusterGroup({
  showCoverageOnHover: false,
  spiderfyOnMaxZoom: true,
  zoomToBoundsOnClick: true,
  maxClusterRadius: 52,
  disableClusteringAtZoom: 8,
  iconCreateFunction(cluster) {
    const count = cluster.getChildCount();
    const sizeClass = count < 4 ? "ship-cluster-small" : count < 7 ? "ship-cluster-medium" : "ship-cluster-large";

    return L.divIcon({
      html: `<span class="ship-cluster-count">${count}</span>`,
      className: `ship-cluster-marker ${sizeClass}`,
      iconSize: L.point(42, 42)
    });
  }
}).addTo(map);
const routesLayer = L.layerGroup().addTo(map);
const trailsLayer = L.layerGroup().addTo(map);
const sailingItineraryLayer = L.layerGroup().addTo(map);
const dclPortsLayer = L.layerGroup().addTo(map);
const parksLayer = L.layerGroup();
const waterWaveLayer = L.layerGroup();
const mapLayers = {
  ships: true,
  routes: true,
  trails: true,
  ports: true,
  parks: false,
  waves: !window.matchMedia("(max-width: 700px)").matches
};
const markers = new Map();
const markerSlideFrames = new Map();
const waterWaveMarkers = [];
const routeLines = new Map();
const trailLines = new Map();
const sailingItineraryMarkers = new Map();
let positionTrails = new Map();
const portMarkers = new Map();
const dclPortMarkers = new Map();
const disneyParkMarkers = new Map();
let hasFitMap = false;
let currentSnapshot = null;
let refreshTimer = null;
let selectedShipMmsi = null;
let parksVisible = false;
let suppressUrlSync = false;
let pendingUrlShip = null;
let pendingUrlRegion = null;

function setActiveView(target) {
  toggleButtons.forEach((item) => {
    item.classList.toggle("is-active", item.dataset.viewTarget === target);
  });

  panels.forEach((panel) => {
    panel.classList.toggle("is-active", panel.dataset.view === target);
  });

  if (target === "map") {
    setTimeout(() => map.invalidateSize(), 150);
  }
}

toggleButtons.forEach((button) => {
  button.addEventListener("click", () => {
    setActiveView(button.dataset.viewTarget);
  });
});

function setFleetDrawerOpen(isOpen) {
  fleetDrawer.open = isOpen;
  fleetToggle.textContent = isOpen ? "Hide fleet" : "Show fleet";
  fleetToggle.setAttribute("aria-expanded", String(isOpen));
}

fleetToggle.addEventListener("click", () => {
  setFleetDrawerOpen(!fleetDrawer.open);
});

fleetDrawer.addEventListener("sl-after-show", () => {
  setTimeout(() => map.invalidateSize(), 180);
});

fleetDrawer.addEventListener("sl-after-hide", () => {
  setTimeout(() => map.invalidateSize(), 180);
});

viewAllButton.addEventListener("click", () => {
  clearActiveRegionButtons();
  clearSelectedShip({ updateUrl: false });
  updateMapUrl({ region: null, ship: null });
  fitAllShipsOnMap();
});

regionButtons.forEach((button) => {
  if (button.dataset.region === "parks") {
    button.setAttribute("aria-pressed", "false");
  }

  button.addEventListener("click", () => {
    handleRegionButtonClick(button);
  });
});

if (regionMoreMenu) {
  regionMoreMenu.addEventListener("toggle", updateMapToolbarHeight);
}

if (mapLayersMenu) {
  mapLayersMenu.addEventListener("toggle", updateMapToolbarHeight);
}

layerToggleInputs.forEach((input) => {
  const layerKey = input.dataset.layer;
  if (!layerKey || !(layerKey in mapLayers)) {
    return;
  }

  input.checked = mapLayers[layerKey];
  input.addEventListener("change", () => {
    mapLayers[layerKey] = input.checked;
    if (layerKey === "parks") {
      setDisneyParksVisible(input.checked, { updateUrl: false });
    } else {
      applyMapLayerVisibility();
      if (currentSnapshot) {
        syncMap(currentSnapshot.ships);
        syncPorts(currentSnapshot.ports);
      }
    }
  });
});

window.addEventListener("popstate", () => {
  applyMapUrlState({ fromPopState: true });
});

parseMapUrlOnLoad();
positionTrails = loadPositionTrails();
const initialUrlState = readMapUrlState();
setColorScheme(initialUrlState.theme || readColorScheme(), {
  updateUrl: false,
  persist: !initialUrlState.theme
});
applyMapLayerVisibility();
requestAnimationFrame(() => map.invalidateSize());

if (colorSchemeToggle) {
  colorSchemeToggle.addEventListener("click", () => {
    const nextScheme = readColorScheme() === "dark" ? "light" : "dark";
    setColorScheme(nextScheme);
  });
}

aboutOpen.addEventListener("click", () => {
  aboutDialog.show();
});

function updateMapToolbarHeight() {
  document.documentElement.style.setProperty("--map-toolbar-height", `${mapToolbar.offsetHeight}px`);
}

updateMapToolbarHeight();
if ("ResizeObserver" in window) {
  new ResizeObserver(updateMapToolbarHeight).observe(mapToolbar);
} else {
  window.addEventListener("resize", updateMapToolbarHeight);
}

function formatTime(value) {
  if (!value) {
    return "No data yet";
  }

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
    timeStyle: "short"
  }).format(date);
}

function formatCoordinate(latitude, longitude) {
  if (latitude === null || latitude === undefined || longitude === null || longitude === undefined) {
    return "Awaiting position";
  }

  return `${latitude.toFixed(4)}, ${longitude.toFixed(4)}`;
}

function formatSpeed(speedKnots) {
  if (speedKnots === null || speedKnots === undefined || Number.isNaN(speedKnots)) {
    return "Unknown";
  }

  return `${speedKnots.toFixed(1)} kn`;
}

function getShipStyle(shipOrMmsi) {
  return DISNEY_SHIP_STYLES.get(shipKey(shipOrMmsi)) ?? DEFAULT_SHIP_STYLE;
}

function normalizeHeading(value) {
  const heading = Number(value);
  if (!Number.isFinite(heading) || heading === 511) {
    return null;
  }

  return ((heading % 360) + 360) % 360;
}

function getShipHeading(ship) {
  return normalizeHeading(ship.heading) ?? normalizeHeading(ship.course) ?? null;
}

function formatHeading(ship) {
  const heading = getShipHeading(ship);
  if (heading === null) {
    return "Not reported";
  }

  return `${Math.round(heading)}°`;
}

function loadPositionTrails() {
  try {
    const stored = localStorage.getItem(TRAIL_STORAGE_KEY);
    if (!stored) {
      return new Map();
    }

    const parsed = JSON.parse(stored);
    if (!parsed || typeof parsed !== "object") {
      return new Map();
    }

    return new Map(
      Object.entries(parsed).map(([mmsi, points]) => [
        mmsi,
        Array.isArray(points)
          ? points
              .filter(
                (point) =>
                  Number.isFinite(point?.lat) &&
                  Number.isFinite(point?.lng) &&
                  typeof point?.t === "string"
              )
              .slice(-TRAIL_MAX_POINTS)
          : []
      ])
    );
  } catch {
    return new Map();
  }
}

function savePositionTrails() {
  const payload = {};
  for (const [mmsi, points] of positionTrails) {
    if (points.length) {
      payload[mmsi] = points;
    }
  }

  try {
    localStorage.setItem(TRAIL_STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // Ignore quota or privacy errors.
  }
}

function readColorScheme() {
  const fromDom = document.documentElement.dataset.colorScheme;
  if (fromDom && VALID_COLOR_SCHEMES.has(fromDom)) {
    return fromDom;
  }

  try {
    const stored = localStorage.getItem(COLOR_SCHEME_STORAGE_KEY);
    if (stored && VALID_COLOR_SCHEMES.has(stored)) {
      return stored;
    }

    const legacy = localStorage.getItem(LEGACY_MAP_THEME_STORAGE_KEY);
    if (legacy && VALID_COLOR_SCHEMES.has(legacy)) {
      return legacy;
    }
  } catch {
    // Ignore storage errors.
  }

  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

function setColorScheme(scheme, { updateUrl = true, persist = true } = {}) {
  const nextScheme = VALID_COLOR_SCHEMES.has(scheme) ? scheme : "light";
  if (nextScheme === currentMapTheme && baseTileLayer) {
    document.documentElement.dataset.colorScheme = nextScheme;
    document.documentElement.dataset.mapTheme = nextScheme;
    document.documentElement.classList.toggle("sl-theme-dark", nextScheme === "dark");
    syncColorSchemeToggle();
    return;
  }

  currentMapTheme = nextScheme;
  document.documentElement.dataset.colorScheme = nextScheme;
  document.documentElement.dataset.mapTheme = nextScheme;
  document.documentElement.classList.toggle("sl-theme-dark", nextScheme === "dark");
  syncColorSchemeToggle();

  if (baseTileLayer) {
    map.removeLayer(baseTileLayer);
  }

  baseTileLayer = L.tileLayer(MAP_TILE_THEMES[nextScheme].url, {
    maxZoom: 20,
    subdomains: "abcd",
    attribution: tileAttribution
  }).addTo(map);

  if (persist) {
    try {
      localStorage.setItem(COLOR_SCHEME_STORAGE_KEY, nextScheme);
    } catch {
      // Ignore storage errors.
    }
  }

  if (updateUrl && !suppressUrlSync) {
    updateMapUrl({ theme: nextScheme }, { replace: true });
  }
}

function syncColorSchemeToggle() {
  if (!colorSchemeToggle) {
    return;
  }

  const isDark = readColorScheme() === "dark";
  colorSchemeToggle.textContent = isDark ? "Light mode" : "Dark mode";
  colorSchemeToggle.setAttribute("aria-pressed", String(isDark));
  colorSchemeToggle.setAttribute(
    "aria-label",
    isDark ? "Switch to light mode" : "Switch to dark mode"
  );
  colorSchemeToggle.title = isDark ? "Switch to light mode" : "Switch to dark mode";
}

function readMapUrlState() {
  const params = new URLSearchParams(window.location.search);
  const ship = params.get("ship");
  const region = params.get("region");
  const theme = params.get("theme");
  return {
    ship: ship && DISNEY_SHIP_STYLES.has(ship) ? ship : null,
    region: region && VALID_URL_REGION_KEYS.has(region) ? region : null,
    theme: theme && VALID_COLOR_SCHEMES.has(theme) ? theme : null
  };
}

function updateMapUrl(partial = {}, { replace = false } = {}) {
  if (suppressUrlSync) {
    return;
  }

  const url = new URL(window.location.href);
  if ("ship" in partial) {
    if (partial.ship) {
      url.searchParams.set("ship", partial.ship);
    } else {
      url.searchParams.delete("ship");
    }
  }

  if ("region" in partial) {
    if (partial.region) {
      url.searchParams.set("region", partial.region);
    } else {
      url.searchParams.delete("region");
    }
  }

  if ("theme" in partial) {
    if (partial.theme && partial.theme !== "light") {
      url.searchParams.set("theme", partial.theme);
    } else {
      url.searchParams.delete("theme");
    }
  }

  const next = `${url.pathname}${url.search}${url.hash}`;
  const current = `${window.location.pathname}${window.location.search}${window.location.hash}`;
  if (next === current) {
    return;
  }

  const state = readMapUrlState();
  if (replace) {
    window.history.replaceState(state, "", next);
  } else {
    window.history.pushState(state, "", next);
  }
}

function parseMapUrlOnLoad() {
  const { ship, region } = readMapUrlState();
  pendingUrlShip = ship;
  pendingUrlRegion = region;

  if (region === "parks") {
    mapLayers.parks = true;
    parksVisible = true;
    syncLayerToggleInputs();
  }
}

function syncLayerToggleInputs() {
  layerToggleInputs.forEach((input) => {
    const layerKey = input.dataset.layer;
    if (layerKey in mapLayers) {
      input.checked = mapLayers[layerKey];
    }
  });
}

function applyMapLayerVisibility() {
  const toggleLayer = (layer, enabled) => {
    if (enabled) {
      if (!map.hasLayer(layer)) {
        map.addLayer(layer);
      }
      return;
    }

    if (map.hasLayer(layer)) {
      map.removeLayer(layer);
    }
  };

  toggleLayer(shipMarkersLayer, mapLayers.ships);
  toggleLayer(routesLayer, mapLayers.routes);
  toggleLayer(trailsLayer, mapLayers.trails);
  toggleLayer(dclPortsLayer, mapLayers.ports);
  toggleLayer(parksLayer, mapLayers.parks && parksVisible);
  toggleLayer(waterWaveLayer, mapLayers.waves);
  updateWaterWaveVisibility();
}

function applyMapUrlState({ fromPopState = false } = {}) {
  const urlState = readMapUrlState();
  const ship = fromPopState ? urlState.ship : pendingUrlShip ?? urlState.ship;
  const region = fromPopState ? urlState.region : pendingUrlRegion ?? urlState.region;
  pendingUrlShip = null;
  pendingUrlRegion = null;
  suppressUrlSync = true;

  setColorScheme(urlState.theme || readColorScheme(), {
    updateUrl: false,
    persist: !urlState.theme
  });

  if (region === "parks") {
    setDisneyParksVisible(true, { updateUrl: false });
  } else {
    if (parksVisible) {
      setDisneyParksVisible(false, { updateUrl: false });
    }
    if (region && REGION_BOUNDS[region]) {
      const button = regionButtons.find((item) => item.dataset.region === region);
      fitRegionOnMap(REGION_BOUNDS[region]);
      setActiveRegionButton(button ?? null);
    } else if (!ship) {
      clearActiveRegionButtons();
    }
  }

  if (ship) {
    focusShipOnMap(ship, { updateUrl: false });
  } else if (!region || region === "parks") {
    clearSelectedShip({ updateUrl: false });
  }

  suppressUrlSync = false;
}

function clearActiveRegionButtons() {
  regionButtons.forEach((button) => {
    if (button.dataset.region === "parks") {
      return;
    }
    setRegionButtonActive(button, false);
  });
  if (regionMoreMenu) {
    regionMoreMenu.classList.remove("is-active");
  }
}

function setActiveRegionButton(button) {
  clearActiveRegionButtons();
  if (!button) {
    return;
  }

  setRegionButtonActive(button, true);
  if (regionMoreMenu?.contains(button)) {
    regionMoreMenu.classList.add("is-active");
  }
}

function handleRegionButtonClick(button) {
  const regionKey = button.dataset.region;
  if (!regionKey) {
    return;
  }

  if (regionKey === "parks") {
    toggleDisneyParks();
    return;
  }

  if (REGION_BOUNDS[regionKey]) {
    clearSelectedShip({ updateUrl: false });
    fitRegionOnMap(REGION_BOUNDS[regionKey]);
    setActiveRegionButton(button);
    updateMapUrl({ region: regionKey, ship: null });
  }

  if (regionMoreMenu?.open) {
    regionMoreMenu.open = false;
  }
}

function renderFleetLegend(ships = currentSnapshot?.ships || []) {
  if (!fleetLegendShips) {
    return;
  }

  const legendShips = sortShipsByFleetAge(ships);
  fleetLegendShips.innerHTML = legendShips
    .map((ship) => {
      const style = getShipStyle(ship);
      return `
        <li>
          <span
            class="legend-ship-swatch"
            style="--ship-hull: ${style.hull}; --ship-keel: ${style.keel}"
            aria-hidden="true"
          ></span>
          <span>${escapeHtml(style.code)} ${escapeHtml(style.name)}</span>
        </li>
      `;
    })
    .join("");
}

function normalizeDestination(value) {
  if (!value || typeof value !== "string") {
    return null;
  }

  const normalized = value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toUpperCase()
    .replace(/\b(THE\s+)?PORT\s+OF\b/g, " ")
    .replace(/[^A-Z0-9]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  return normalized || null;
}

function getDestinationCoordinate(destination) {
  const normalized = normalizeDestination(destination);
  if (!normalized) {
    return null;
  }

  const directMatch = PORT_COORDINATES.get(normalized);
  if (directMatch) {
    return directMatch;
  }

  for (const [alias, coordinate] of PORT_COORDINATES) {
    if (alias.length >= 6 && normalized.includes(alias)) {
      return coordinate;
    }
  }

  return null;
}

function coordinatesMatch(point, port) {
  return port.latitude !== null
    && port.longitude !== null
    && Math.abs(point[0] - port.latitude) < 0.005
    && Math.abs(point[1] - port.longitude) < 0.005;
}

function getDestinationPort(destination) {
  const normalized = normalizeDestination(destination);
  const ports = currentSnapshot?.ports || [];
  if (!normalized || !ports.length) {
    return null;
  }

  const directMatch = ports.find((port) => normalizeDestination(port.name) === normalized);
  if (directMatch) {
    return directMatch;
  }

  const nameMatch = ports.find((port) => {
    const portName = normalizeDestination(port.name);
    return portName?.length >= 6 && (normalized.includes(portName) || portName.includes(normalized));
  });
  if (nameMatch) {
    return nameMatch;
  }

  const destinationCoordinate = getDestinationCoordinate(destination);
  return destinationCoordinate
    ? ports.find((port) => coordinatesMatch(destinationCoordinate, port)) || null
    : null;
}

function destinationMarkup(destination) {
  const destinationPort = getDestinationPort(destination);
  const label = escapeHtml(destinationPort?.name || destination || "Not reported");
  return destinationPort?.detailUrl
    ? `<a href="${escapeHtml(destinationPort.detailUrl)}" target="_blank" rel="noreferrer">${label}</a>`
    : label;
}

function getShipMarkerCoordinate(ship) {
  if (hasCoordinatePair(ship)) {
    return {
      latitude: ship.latitude,
      longitude: ship.longitude,
      plotStatus: "live",
      estimateSource: null
    };
  }

  const lastPortCoordinate = getDestinationCoordinate(ship.lastPort);
  if (lastPortCoordinate) {
    return {
      latitude: lastPortCoordinate[0],
      longitude: lastPortCoordinate[1],
      plotStatus: "estimated",
      estimateSource: ship.lastPort || "Last port"
    };
  }

  const destinationCoordinate = getDestinationCoordinate(ship.destination);
  if (destinationCoordinate) {
    return {
      latitude: destinationCoordinate[0],
      longitude: destinationCoordinate[1],
      plotStatus: "estimated",
      estimateSource: ship.destination || "Next destination"
    };
  }

  const departurePortCoordinate = getDestinationCoordinate(ship.activeSailing?.departurePort);
  if (departurePortCoordinate) {
    return {
      latitude: departurePortCoordinate[0],
      longitude: departurePortCoordinate[1],
      plotStatus: "estimated",
      estimateSource: ship.activeSailing?.departurePort || "Departure port"
    };
  }

  const fallbackPort = DISNEY_SHIP_FALLBACK_PORTS.get(shipKey(ship));
  const fallbackPortCoordinate = getDestinationCoordinate(fallbackPort);
  if (fallbackPortCoordinate) {
    return {
      latitude: fallbackPortCoordinate[0],
      longitude: fallbackPortCoordinate[1],
      plotStatus: "estimated",
      estimateSource: fallbackPort || "Home port"
    };
  }

  return null;
}

function getPlotStatus(ship) {
  return getShipMarkerCoordinate(ship)?.plotStatus ?? "none";
}

function countPlotStatuses(ships) {
  const counts = { live: 0, estimated: 0, none: 0 };
  ships.forEach((ship) => {
    counts[getPlotStatus(ship)] += 1;
  });
  return counts;
}

function formatFleetPlotSummary(ships) {
  const counts = countPlotStatuses(ships);
  const plotted = counts.live + counts.estimated;

  if (!ships.length) {
    return "No ships configured";
  }

  if (!plotted) {
    return `No ships plotted yet (${ships.length} in fleet)`;
  }

  const detail = [
    counts.live ? `${counts.live} live` : null,
    counts.estimated ? `${counts.estimated} estimated` : null
  ]
    .filter(Boolean)
    .join(", ");

  const awaiting = counts.none ? ` • ${counts.none} awaiting position` : "";
  return `${plotted} of ${ships.length} on map (${detail})${awaiting}`;
}

function formatShipPosition(ship) {
  const coordinate = getShipMarkerCoordinate(ship);
  const plotStatus = getPlotStatus(ship);

  if (plotStatus === "live") {
    return formatCoordinate(ship.latitude, ship.longitude);
  }

  if (plotStatus === "estimated" && coordinate) {
    const coords = formatCoordinate(coordinate.latitude, coordinate.longitude);
    return coordinate.estimateSource ? `${coords} (est. ${coordinate.estimateSource})` : coords;
  }

  return "Awaiting position";
}

function plotStatusLabel(plotStatus) {
  if (plotStatus === "live") {
    return "Live AIS";
  }
  if (plotStatus === "estimated") {
    return "Estimated";
  }
  return "Not plotted";
}

function plotBadgeVariant(plotStatus) {
  if (plotStatus === "live") {
    return "success";
  }
  if (plotStatus === "estimated") {
    return "warning";
  }
  return "neutral";
}

function setRegionButtonActive(button, isActive) {
  if (!(button instanceof HTMLElement)) {
    return;
  }

  if (button.tagName === "SL-BUTTON") {
    button.variant = isActive ? "primary" : "default";
    return;
  }

  button.classList.toggle("is-active", isActive);
}

function shipFocusAriaLabel(ship) {
  const plotStatus = getPlotStatus(ship);
  if (plotStatus === "live") {
    return `Show live position for ${ship.name} on the map`;
  }
  if (plotStatus === "estimated") {
    return `Show estimated position for ${ship.name} on the map`;
  }
  return `${ship.name} does not have a position to show on the map yet`;
}

function shipCardActionCopy(ship) {
  const plotStatus = getPlotStatus(ship);
  if (plotStatus === "live") {
    return "Tap to zoom to live position";
  }
  if (plotStatus === "estimated") {
    return "Tap to zoom to estimated position";
  }
  return "Waiting for a reported position";
}

function plotStatusBadgeMarkup(ship) {
  const plotStatus = getPlotStatus(ship);
  if (plotStatus === "none") {
    return "";
  }

  const coordinate = getShipMarkerCoordinate(ship);
  const detail =
    plotStatus === "estimated" && coordinate?.estimateSource
      ? ` • ${escapeHtml(coordinate.estimateSource)}`
      : "";

  return `<p class="popup-status popup-status-${plotStatus}">${plotStatusLabel(plotStatus)} position${detail}</p>`;
}

function toLatLngBounds(bounds) {
  if (bounds instanceof L.LatLngBounds) {
    return bounds;
  }

  if (!Array.isArray(bounds) || !bounds.length) {
    return null;
  }

  if (bounds.length === 2 && Array.isArray(bounds[0]) && bounds[0].length === 2) {
    return L.latLngBounds(bounds);
  }

  return L.latLngBounds(bounds);
}

function extractEndingPortFromTitle(title) {
  const match = cleanText(title)?.match(/\bending in (.+)$/i);
  return match ? cleanText(match[1]) : null;
}

function cleanText(value) {
  if (!value || typeof value !== "string") {
    return null;
  }

  const trimmed = value.replace(/\s+/g, " ").trim();
  return trimmed || null;
}

function getActiveSailingItineraryPorts(ship) {
  const sailing = ship?.activeSailing;
  if (!sailing) {
    return [];
  }

  const ports = [];
  if (sailing.departurePort) {
    ports.push({ name: sailing.departurePort, role: "departure" });
  }

  const endingPort = extractEndingPortFromTitle(sailing.title);
  if (endingPort && endingPort !== sailing.departurePort) {
    ports.push({ name: endingPort, role: "ending" });
  }

  return ports;
}

function activeSailingItineraryMarkup(ship) {
  const ports = getActiveSailingItineraryPorts(ship);
  if (!ports.length) {
    return "";
  }

  const labels = ports.map((port) => {
    const label = port.role === "ending" ? `Ending: ${port.name}` : `From: ${port.name}`;
    return escapeHtml(label);
  });

  return `<p class="popup-copy">${labels.join(" • ")}</p>`;
}

function formatSailingDateRange(departureDate, returnDate) {
  const departure = departureDate ? new Date(departureDate) : null;
  const returning = returnDate ? new Date(returnDate) : null;
  if (
    !departure ||
    !returning ||
    Number.isNaN(departure.getTime()) ||
    Number.isNaN(returning.getTime())
  ) {
    return null;
  }

  const sameYear = departure.getUTCFullYear() === returning.getUTCFullYear();
  const sameMonth = sameYear && departure.getUTCMonth() === returning.getUTCMonth();
  const departureLabel = departure.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: sameYear ? undefined : "numeric",
    timeZone: "UTC"
  });
  const returnLabel = returning.toLocaleDateString(undefined, {
    month: sameMonth ? undefined : "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC"
  });

  return `${departureLabel}-${returnLabel}`;
}

function activeSailingMarkup(ship) {
  const sailing = ship.activeSailing;
  if (!sailing?.code) {
    return "";
  }

  const codeMarkup = sailing.url
    ? `<a href="${escapeHtml(sailing.url)}" target="_blank" rel="noreferrer">${escapeHtml(sailing.code)}</a>`
    : escapeHtml(sailing.code);
  const dateRange = formatSailingDateRange(sailing.departureDate, sailing.returnDate);
  const dateLine = dateRange ? `<p class="popup-copy">Dates: ${escapeHtml(dateRange)}</p>` : "";

  return `<p class="popup-copy">Sailing: ${codeMarkup}</p>${dateLine}${activeSailingItineraryMarkup(ship)}`;
}

function activeSailingCodeMarkup(ship) {
  const sailing = ship.activeSailing;
  if (!sailing?.code) {
    return "Not reported";
  }

  const code = sailing.url
    ? `<a href="${escapeHtml(sailing.url)}" target="_blank" rel="noreferrer">${escapeHtml(sailing.code)}</a>`
    : escapeHtml(sailing.code);
  const dateRange = formatSailingDateRange(sailing.departureDate, sailing.returnDate);

  return dateRange ? `${code}<span class="sailing-date-range"> • ${escapeHtml(dateRange)}</span>` : code;
}

function recordPositionTrails(ships) {
  let changed = false;

  ships.forEach((ship) => {
    const id = shipKey(ship);
    const coordinate = getShipMarkerCoordinate(ship);
    if (!coordinate) {
      return;
    }

    const point = {
      lat: coordinate.latitude,
      lng: coordinate.longitude,
      t: ship.lastSeen || new Date().toISOString()
    };
    const trail = positionTrails.get(id) || [];
    const last = trail[trail.length - 1];
    if (last) {
      const moved = routeDistance([last.lat, last.lng], [point.lat, point.lng]);
      if (moved < TRAIL_MIN_DISTANCE_DEGREES) {
        return;
      }
    }

    positionTrails.set(id, [...trail, point].slice(-TRAIL_MAX_POINTS));
    changed = true;
  });

  if (changed) {
    savePositionTrails();
  }
}

function removeShipTrail(mmsi) {
  const id = shipKey(mmsi);
  const line = trailLines.get(id);
  if (line) {
    trailsLayer.removeLayer(line);
    trailLines.delete(id);
  }
}

function syncTrails(ships) {
  const liveIds = new Set(ships.map((ship) => shipKey(ship)));

  if (!mapLayers.trails) {
    for (const line of trailLines.values()) {
      trailsLayer.removeLayer(line);
    }
    trailLines.clear();
    return;
  }

  ships.forEach((ship) => {
    const id = shipKey(ship);
    const trail = positionTrails.get(id);
    if (!trail || trail.length < 2) {
      removeShipTrail(id);
      return;
    }

    const latLngs = trail.map((point) => [point.lat, point.lng]);
    const isSelected = selectedShipMmsi === id;
    const style = isSelected
      ? {
          className: "ship-trail-line ship-trail-line-selected",
          color: "#123d73",
          weight: 3,
          opacity: 0.82,
          lineCap: "round"
        }
      : {
          className: "ship-trail-line",
          color: "#5a6e84",
          weight: 2,
          opacity: 0.42,
          lineCap: "round"
        };

    let line = trailLines.get(id);
    if (!line) {
      line = L.polyline(latLngs, style).addTo(trailsLayer);
      trailLines.set(id, line);
    } else {
      line.setStyle(style);
      line.setLatLngs(latLngs);
      if (!trailsLayer.hasLayer(line)) {
        line.addTo(trailsLayer);
      }
    }

    line.bindTooltip(`${ship.name} track (${trail.length} points)`, { sticky: true });
  });

  for (const [id, line] of trailLines) {
    if (!liveIds.has(id)) {
      trailsLayer.removeLayer(line);
      trailLines.delete(id);
    }
  }
}

function clearSailingItineraryMarkers() {
  for (const marker of sailingItineraryMarkers.values()) {
    sailingItineraryLayer.removeLayer(marker);
  }
  sailingItineraryMarkers.clear();
}

function syncSailingItinerary(ship) {
  clearSailingItineraryMarkers();
  if (!ship) {
    return;
  }

  getActiveSailingItineraryPorts(ship).forEach((port, index) => {
    const coordinate = getDestinationCoordinate(port.name);
    if (!coordinate) {
      return;
    }

    const isEnding = port.role === "ending";
    const marker = L.circleMarker(coordinate, {
      className: isEnding ? "sailing-itinerary-port sailing-itinerary-port-ending" : "sailing-itinerary-port",
      radius: isEnding ? 6 : 5,
      color: isEnding ? "#a66910" : "#123d73",
      weight: 2,
      fillColor: "#ffffff",
      fillOpacity: 0.92
    }).addTo(sailingItineraryLayer);

    marker.bindPopup(
      `<div><strong>${escapeHtml(port.name)}</strong><p class="popup-copy">${isEnding ? "Ending port" : "Departure port"} • ${escapeHtml(ship.name)}</p></div>`
    );
    marker.bindTooltip(`${isEnding ? "Ending" : "Departure"}: ${port.name}`);
    sailingItineraryMarkers.set(`${shipKey(ship)}-${index}`, marker);
  });
}

function syncSailingOverlay(ship) {
  if (!sailingOverlay) {
    return;
  }

  if (!ship?.activeSailing) {
    sailingOverlay.hidden = true;
    sailingOverlay.innerHTML = "";
    return;
  }

  const sailing = ship.activeSailing;
  const codeMarkup = sailing.url
    ? `<a href="${escapeHtml(sailing.url)}" target="_blank" rel="noreferrer">${escapeHtml(sailing.code || "Sailing")}</a>`
    : escapeHtml(sailing.code || "Sailing");
  const dateRange = formatSailingDateRange(sailing.departureDate, sailing.returnDate);
  const itineraryPorts = getActiveSailingItineraryPorts(ship);
  const itineraryLine = itineraryPorts.length
    ? `<p class="sailing-overlay-itinerary">${itineraryPorts.map((port) => escapeHtml(port.name)).join(" → ")}</p>`
    : "";
  const titleLine = sailing.title ? `<p class="sailing-overlay-title">${escapeHtml(sailing.title)}</p>` : "";

  sailingOverlay.innerHTML = `
    <div class="sailing-overlay-card">
      <p class="sailing-overlay-eyebrow">${escapeHtml(ship.name)}</p>
      <h3 class="sailing-overlay-heading">${codeMarkup}</h3>
      ${titleLine}
      ${dateRange ? `<p class="sailing-overlay-dates">${escapeHtml(dateRange)}</p>` : ""}
      ${itineraryLine}
    </div>
  `;
  sailingOverlay.hidden = false;
}

function getSeaRouteWaypoints(destination) {
  const normalized = normalizeDestination(destination);
  if (!normalized) {
    return [];
  }

  const directMatch = SEA_ROUTE_WAYPOINTS.get(normalized);
  if (directMatch) {
    return directMatch;
  }

  for (const [alias, waypoints] of SEA_ROUTE_WAYPOINTS) {
    if (alias.length >= 6 && normalized.includes(alias)) {
      return waypoints;
    }
  }

  return [];
}

function routeDistance(pointA, pointB) {
  const latitudeDelta = pointA[0] - pointB[0];
  const longitudeDelta = (pointA[1] - pointB[1]) * Math.cos(((pointA[0] + pointB[0]) / 2) * Math.PI / 180);

  return Math.hypot(latitudeDelta, longitudeDelta);
}

function prefersReducedMotion() {
  return reducedMotionQuery.matches;
}

function cancelMarkerAnimation(mmsi) {
  const frameId = markerSlideFrames.get(mmsi);
  if (frameId != null) {
    cancelAnimationFrame(frameId);
    markerSlideFrames.delete(mmsi);
  }
}

function animateMarkerTo(marker, targetLatLng, mmsi) {
  const target = L.latLng(targetLatLng[0], targetLatLng[1]);
  const current = marker.getLatLng();

  if (
    prefersReducedMotion() ||
    (Math.abs(current.lat - target.lat) < 0.00001 && Math.abs(current.lng - target.lng) < 0.00001)
  ) {
    cancelMarkerAnimation(mmsi);
    marker.setLatLng(target);
    return;
  }

  cancelMarkerAnimation(mmsi);
  const start = { lat: current.lat, lng: current.lng };
  const startTime = performance.now();

  const step = (now) => {
    const progress = Math.min(1, (now - startTime) / MARKER_SLIDE_MS);
    const eased = progress < 0.5 ? 2 * progress * progress : 1 - Math.pow(-2 * progress + 2, 2) / 2;
    const lat = start.lat + (target.lat - start.lat) * eased;
    const lng = start.lng + (target.lng - start.lng) * eased;
    marker.setLatLng([lat, lng]);

    if (progress < 1) {
      markerSlideFrames.set(mmsi, requestAnimationFrame(step));
      return;
    }

    markerSlideFrames.delete(mmsi);
  };

  markerSlideFrames.set(mmsi, requestAnimationFrame(step));
}

function interpolateGreatCircle(pointA, pointB, segments = ROUTE_GEODESIC_SEGMENTS) {
  const lat1 = (pointA[0] * Math.PI) / 180;
  const lon1 = (pointA[1] * Math.PI) / 180;
  const lat2 = (pointB[0] * Math.PI) / 180;
  const lon2 = (pointB[1] * Math.PI) / 180;
  const deltaLat = lat2 - lat1;
  const deltaLon = lon2 - lon1;
  const sinHalfChord =
    Math.sin(deltaLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(deltaLon / 2) ** 2;

  if (sinHalfChord < 1e-12) {
    return [pointA, pointB];
  }

  const angularDistance = 2 * Math.asin(Math.sqrt(sinHalfChord));
  const sinDistance = Math.sin(angularDistance);
  const points = [];

  for (let index = 0; index <= segments; index += 1) {
    const fraction = index / segments;
    const weightA = Math.sin((1 - fraction) * angularDistance) / sinDistance;
    const weightB = Math.sin(fraction * angularDistance) / sinDistance;
    const x =
      weightA * Math.cos(lat1) * Math.cos(lon1) + weightB * Math.cos(lat2) * Math.cos(lon2);
    const y =
      weightA * Math.cos(lat1) * Math.sin(lon1) + weightB * Math.cos(lat2) * Math.sin(lon2);
    const z = weightA * Math.sin(lat1) + weightB * Math.sin(lat2);
    points.push([(Math.atan2(z, Math.hypot(x, y)) * 180) / Math.PI, (Math.atan2(y, x) * 180) / Math.PI]);
  }

  return points;
}

function smoothRoutePoints(points) {
  if (points.length < 2) {
    return points;
  }

  const smooth = [];

  for (let index = 0; index < points.length - 1; index += 1) {
    const start = points[index];
    const end = points[index + 1];
    const leg =
      routeDistance(start, end) < ROUTE_GEODESIC_MIN_LEG_DEGREES
        ? [start, end]
        : interpolateGreatCircle(start, end);
    smooth.push(...(index === 0 ? leg : leg.slice(1)));
  }

  return smooth;
}

function buildSeaRoute(ship, destinationCoordinate) {
  const start = [ship.latitude, ship.longitude];
  const waypoints = getSeaRouteWaypoints(ship.destination);
  if (!waypoints.length || routeDistance(start, destinationCoordinate) < 0.35) {
    return [start, destinationCoordinate];
  }

  const closestWaypointIndex = waypoints.reduce(
    (closestIndex, waypoint, index) =>
      routeDistance(start, waypoint) < routeDistance(start, waypoints[closestIndex]) ? index : closestIndex,
    0
  );
  const destinationWaypointIndex = waypoints.reduce(
    (closestIndex, waypoint, index) =>
      routeDistance(destinationCoordinate, waypoint) < routeDistance(destinationCoordinate, waypoints[closestIndex])
        ? index
        : closestIndex,
    0
  );
  const routeWaypoints =
    closestWaypointIndex <= destinationWaypointIndex
      ? waypoints.slice(closestWaypointIndex, destinationWaypointIndex + 1)
      : waypoints.slice(destinationWaypointIndex, closestWaypointIndex + 1).reverse();

  if (
    routeWaypoints.length &&
    routeDistance(start, destinationCoordinate) < routeDistance(start, routeWaypoints[0])
  ) {
    return [start, destinationCoordinate];
  }

  return [start, ...routeWaypoints, destinationCoordinate];
}

function getShipFleetOrder(ship) {
  return ship.fleetOrder ?? DISNEY_SHIP_FLEET_ORDER.get(shipKey(ship)) ?? Number.MAX_SAFE_INTEGER;
}

function sortShipsByFleetAge(ships) {
  return [...ships].sort((a, b) =>
    getShipFleetOrder(a) - getShipFleetOrder(b)
    || a.name.localeCompare(b.name)
  );
}

function shipNameMarkup(ship) {
  const shipName = escapeHtml(ship.name);
  const officialShipUrl = ship.officialShipUrl || DISNEY_SHIP_OFFICIAL_URLS.get(shipKey(ship));
  return officialShipUrl
    ? `<a class="ship-name-link" href="${escapeHtml(officialShipUrl)}" target="_blank" rel="noreferrer">${shipName}</a>`
    : shipName;
}

function renderFleet(ships) {
  fleetSummary.textContent = formatFleetPlotSummary(ships);
  renderFleetLegend(ships);

  if (!ships.length) {
    shipList.innerHTML = `<sl-alert variant="neutral" open>No ships are configured.</sl-alert>`;
    return;
  }

  shipList.innerHTML = sortShipsByFleetAge(ships)
    .map((ship) => {
      const plotStatus = getPlotStatus(ship);
      const cardClasses = ["ship-card", `plot-${plotStatus}`];
      if (plotStatus !== "none") {
        cardClasses.push("has-plot");
      }
      if (selectedShipMmsi === shipKey(ship)) {
        cardClasses.push("is-selected");
      }

      const interactiveAttrs =
        plotStatus === "none"
          ? 'aria-disabled="true"'
          : 'tabindex="0" role="button"';

      const shipStyle = getShipStyle(ship);

      return `
        <sl-card
          class="${cardClasses.join(" ")}"
          data-ship-mmsi="${ship.mmsi}"
          ${interactiveAttrs}
          aria-label="${shipFocusAriaLabel(ship)}"
        >
          <div class="ship-card-top">
            <div class="ship-card-title">
              <span
                class="ship-card-swatch"
                style="--ship-hull: ${shipStyle.hull}; --ship-keel: ${shipStyle.keel}"
                aria-hidden="true"
              ></span>
              <div>
                <h3>${shipNameMarkup(ship)}</h3>
                <p class="ship-subline">${ship.className} • ${ship.homeRegion}</p>
              </div>
            </div>
            <sl-badge variant="${plotBadgeVariant(plotStatus)}" pill>${plotStatusLabel(plotStatus)}</sl-badge>
          </div>

          <div class="ship-grid">
            <div class="ship-metric">
              <span>Map position</span>
              <strong>${formatShipPosition(ship)}</strong>
            </div>
            <div class="ship-metric">
              <span>Next destination</span>
              <strong>${ship.destination || "Not reported"}</strong>
            </div>
            <div class="ship-metric">
              <span>Speed</span>
              <strong>${formatSpeed(ship.speedKnots)}</strong>
            </div>
            <div class="ship-metric">
              <span>ETA</span>
              <strong>${ship.eta ? formatTime(ship.eta) : "Not reported"}</strong>
            </div>
            <div class="ship-metric">
              <span>Sailing</span>
              <strong>${activeSailingCodeMarkup(ship)}</strong>
            </div>
          </div>

          <p class="ship-meta">
            Last Report: ${formatTime(ship.lastSeen)}
          </p>
          <p class="ship-card-action">${shipCardActionCopy(ship)}</p>
        </sl-card>
      `;
    })
    .join("");
}

function isInteractiveElement(element) {
  return Boolean(element.closest("a, button, input, select, textarea"));
}

function focusShipOnMap(mmsi, { updateUrl = true } = {}) {
  const id = shipKey(mmsi);
  const marker = markers.get(id);
  const ship = currentSnapshot?.ships?.find((item) => shipKey(item) === id);

  selectedShipMmsi = id;
  syncSailingOverlay(ship || null);
  syncSailingItinerary(ship || null);
  if (currentSnapshot) {
    renderFleet(currentSnapshot.ships);
    syncTrails(currentSnapshot.ships);
  }

  const coordinate = getShipMarkerCoordinate(ship);
  if (!marker || !ship || !coordinate) {
    return;
  }

  setActiveView("map");
  if (window.matchMedia("(max-width: 700px)").matches) {
    setFleetDrawerOpen(false);
  }
  map.flyTo([coordinate.latitude, coordinate.longitude], Math.max(map.getZoom(), 8), {
    duration: 0.8
  });
  marker.openPopup();

  if (updateUrl) {
    updateMapUrl({ ship: id, region: null });
  }
}

shipList.addEventListener("click", (event) => {
  if (isInteractiveElement(event.target)) {
    return;
  }

  const card = event.target.closest(".ship-card");
  if (!card || card.classList.contains("plot-none")) {
    return;
  }

  focusShipOnMap(card.dataset.shipMmsi);
});

shipList.addEventListener("keydown", (event) => {
  if (isInteractiveElement(event.target)) {
    return;
  }

  if (event.key !== "Enter" && event.key !== " ") {
    return;
  }

  const card = event.target.closest(".ship-card");
  if (!card || card.classList.contains("plot-none")) {
    return;
  }

  event.preventDefault();
  focusShipOnMap(card.dataset.shipMmsi);
});

function popupMarkup(ship) {
  const vesselFinderLink = ship.detailsUrl
    ? `<p class="popup-copy">Source: <a href="${escapeHtml(ship.detailsUrl)}" target="_blank" rel="noreferrer">VesselFinder</a></p>`
    : "";
  const sailingBlock = activeSailingMarkup(ship) || `<p class="popup-copy">Sailing: Not reported</p>`;
  const navigationStatus = ship.navigationStatus?.trim();
  const navigationLine = navigationStatus
    ? `<p class="popup-copy">Navigation: ${escapeHtml(navigationStatus)}</p>`
    : "";
  const headingLine =
    getPlotStatus(ship) === "live"
      ? `<p class="popup-copy">Heading: ${formatHeading(ship)}</p>`
      : "";

  return `
    <div class="ship-popup">
      <strong>${shipNameMarkup(ship)}</strong>
      ${plotStatusBadgeMarkup(ship)}
      <p class="popup-copy">Next stop: ${destinationMarkup(ship.destination)}</p>
      ${sailingBlock}
      <p class="popup-copy">Map position: ${formatShipPosition(ship)}</p>
      ${headingLine}
      <p class="popup-copy">Speed: ${formatSpeed(ship.speedKnots)}</p>
      <p class="popup-copy">ETA: ${ship.eta ? formatTime(ship.eta) : "Not reported"}</p>
      ${navigationLine}
      <p class="popup-copy">Updated: ${formatTime(ship.lastSeen)}</p>
      ${vesselFinderLink}
    </div>
  `;
}

function routePopupMarkup(ship) {
  return `
    <div>
      <strong>${destinationMarkup(ship.destination)}</strong>
      <p class="popup-copy">Next stop for ${ship.name}</p>
    </div>
  `;
}

function shipMarkerIcon(plotStatus = "live") {
  const statusBadge =
    plotStatus === "estimated"
      ? `<span class="ship-marker-badge" aria-hidden="true">Est</span>`
      : "";

  return L.divIcon({
    className: `ship-marker-shell ship-marker-shell--${plotStatus}`,
    html: `
      <div class="ship-marker" aria-hidden="true">
        ${statusBadge}
        <svg viewBox="0 0 64 44">
          <path class="ship-marker-shadow" d="M11 33.6c8.4 5.2 34.5 5.2 42.9 0 2.1 2.8 2 5.3-.3 7.5H14.1c-2.3-2.2-2.5-4.7-.1-7.5z" />
          <path class="ship-marker-hull" d="M4.9 25.7h45.6c4.7 0 8.5-1.9 11.3-5.7-.6 6-3.5 11-8.8 15.1H15.8C10.7 33.6 7.1 30.5 4.9 25.7z" />
          <path class="ship-marker-keel" d="M15.8 35.1H53c-4.2 2.8-10 4.1-17.4 4.1h-3.2c-7.1 0-12.6-1.4-16.6-4.1z" />
          <path class="ship-marker-decks" d="M13.8 23.7h32.4l-3.1-12.4H19.6l-2.1 5.2h-4.2z" />
          <path class="ship-marker-bridge" d="M22.8 9.7h17.6l2.7 6.8H18.7z" />
          <path class="ship-marker-funnel" d="M24.8 4.6h5.5l1 6.7h-7.6z" />
          <path class="ship-marker-funnel" d="M36 4.6h5.5l1 6.7h-7.6z" />
          <path class="ship-marker-window" d="M15.2 27.9h4.8" />
          <path class="ship-marker-window" d="M23 27.9h4.8" />
          <path class="ship-marker-window" d="M30.8 27.9h4.8" />
          <path class="ship-marker-window" d="M38.6 27.9h4.8" />
          <path class="ship-marker-window" d="M46.4 27.9h4.2" />
        </svg>
      </div>
    `,
    iconSize: SHIP_MARKER_SIZE,
    iconAnchor: [SHIP_MARKER_SIZE[0] / 2, 26],
    popupAnchor: [0, -22]
  });
}

function waterWaveIcon(index) {
  return L.divIcon({
    className: "water-wave-shell",
    html: `
      <div class="water-wave water-wave-${index % 3}" aria-hidden="true">
        <svg viewBox="0 0 88 52">
          <path class="water-wave-crest water-wave-crest-back" d="M7 29c8-8 16-8 24 0s16 8 24 0 16-8 26 0" />
          <path class="water-wave-crest" d="M13 36c7-7 14-7 21 0s14 7 21 0 14-7 20 0" />
          <path class="water-wave-spark" d="M62 10l2.1 4.4 4.4 2.1-4.4 2.1L62 23l-2.1-4.4-4.4-2.1 4.4-2.1z" />
        </svg>
      </div>
    `,
    iconSize: WATER_WAVE_MARKER_SIZE,
    iconAnchor: [WATER_WAVE_MARKER_SIZE[0] / 2, WATER_WAVE_MARKER_SIZE[1] / 2]
  });
}

function getWaterWaveOpacity(zoom = map.getZoom()) {
  if (zoom < WATER_WAVE_MIN_ZOOM) {
    return 0;
  }

  if (zoom >= WATER_WAVE_FULL_ZOOM) {
    return 1;
  }

  return (zoom - WATER_WAVE_MIN_ZOOM) / (WATER_WAVE_FULL_ZOOM - WATER_WAVE_MIN_ZOOM);
}

function updateWaterWaveVisibility() {
  const opacity = mapLayers.waves ? getWaterWaveOpacity() : 0;

  waterWaveMarkers.forEach((marker) => {
    marker.setOpacity(opacity);
  });
}

function renderWaterWaves() {
  WATER_WAVE_POINTS.forEach((point, index) => {
    const marker = L.marker(point, {
      icon: waterWaveIcon(index),
      interactive: false,
      keyboard: false,
      pane: "waterDecorPane",
      opacity: getWaterWaveOpacity()
    }).addTo(waterWaveLayer);
    waterWaveMarkers.push(marker);
  });
}

function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function portPopupMarkup(port) {
  const regionList = port.regions?.length ? port.regions.join(", ") : "Disney Cruise Line port";
  const portName = escapeHtml(port.name);
  const portTitle = port.detailUrl
    ? `<a href="${escapeHtml(port.detailUrl)}" target="_blank" rel="noreferrer">${portName}</a>`
    : portName;

  return `
    <div>
      <strong>${portTitle}</strong>
      <p class="popup-copy">${escapeHtml(regionList)}</p>
    </div>
  `;
}

function parkPopupMarkup(park) {
  return `
    <div>
      <strong>${escapeHtml(park.name)}</strong>
      <p class="popup-copy">${escapeHtml(park.resort)}</p>
      <p class="popup-copy">${escapeHtml(park.location)}</p>
    </div>
  `;
}

function parkMarkerIcon(park) {
  return L.divIcon({
    className: "park-marker-shell",
    html: `
      <div class="park-marker" aria-hidden="true">
        <svg viewBox="0 0 48 56">
          <path class="park-marker-pin" d="M24 54s18-16.4 18-32.2C42 11.7 34 3.5 24 3.5S6 11.7 6 21.8C6 37.6 24 54 24 54z" />
          <path class="park-marker-castle" d="M12.2 34.5h23.6v-9.1l-3.4 1.9v-8.6l-3.4 2V12.6l-4.9-4.2-4.9 4.2v8.1l-3.5-2v8.6l-3.5-1.9z" />
          <path class="park-marker-gate" d="M20.8 34.5v-5.2c0-2.1 1.4-3.7 3.2-3.7s3.2 1.6 3.2 3.7v5.2z" />
          <path class="park-marker-roof" d="M10.4 25.4l5.4-7.8 5.3 7.8M18.5 12.6l5.6-7.4 5.4 7.4M27 20.6l5.4-7.8 5.2 7.8" />
          <text class="park-marker-label" x="24" y="45.2" text-anchor="middle">${escapeHtml(park.initials)}</text>
        </svg>
      </div>
    `,
    iconSize: PARK_MARKER_SIZE,
    iconAnchor: [PARK_MARKER_SIZE[0] / 2, PARK_MARKER_SIZE[1] - 2],
    popupAnchor: [0, -38]
  });
}

function getPlottedShipBounds(ships = currentSnapshot?.ships || []) {
  const bounds = ships
    .map((ship) => getShipMarkerCoordinate(ship))
    .filter(Boolean)
    .map((coordinate) => [coordinate.latitude, coordinate.longitude]);

  return bounds.length ? bounds : null;
}

function getDisneyParkLatLngBounds() {
  if (!DISNEY_PARKS.length) {
    return null;
  }

  return L.latLngBounds(DISNEY_PARKS.map((park) => [park.latitude, park.longitude]));
}

function getPortBounds(ports = currentSnapshot?.ports || []) {
  const bounds = ports
    .filter((port) => port.latitude !== null && port.longitude !== null)
    .map((port) => [port.latitude, port.longitude]);

  return bounds.length ? bounds : null;
}

function clearSelectedShip({ updateUrl = true } = {}) {
  selectedShipMmsi = null;
  map.closePopup();
  syncSailingOverlay(null);
  clearSailingItineraryMarkers();
  if (currentSnapshot) {
    renderFleet(currentSnapshot.ships);
    syncTrails(currentSnapshot.ships);
  }

  if (updateUrl) {
    updateMapUrl({ ship: null });
  }
}

function fitRegionOnMap(bounds, options = {}) {
  const latLngBounds = toLatLngBounds(bounds);
  if (!latLngBounds) {
    return false;
  }

  clearSelectedShip({ updateUrl: false });
  setActiveView("map");
  map.fitBounds(latLngBounds, { padding: [36, 36], ...options });
  return true;
}

function fitAllShipsOnMap(ships) {
  const bounds = [
    ...(getPlottedShipBounds(ships) || []),
    ...(getPortBounds(currentSnapshot?.ports) || [])
  ];
  if (!bounds.length) {
    return false;
  }

  clearSelectedShip();
  setActiveView("map");
  map.fitBounds(bounds, { padding: [36, 36], maxZoom: 5 });
  return true;
}

function syncPorts(ports = []) {
  const livePortIds = new Set();

  ports.forEach((port) => {
    if (port.latitude === null || port.longitude === null) {
      return;
    }

    livePortIds.add(port.id);
    let marker = dclPortMarkers.get(port.id);
    if (!marker) {
      marker = L.circleMarker([port.latitude, port.longitude], {
        radius: 6,
        color: "#7b251f",
        weight: 2,
        fillColor: "#d94f3d",
        fillOpacity: 0.9
      }).addTo(dclPortsLayer);
      dclPortMarkers.set(port.id, marker);
    } else {
      marker.setLatLng([port.latitude, port.longitude]);
    }

    marker.bindPopup(portPopupMarkup(port));
    marker.bindTooltip(port.name);
  });

  for (const [id, marker] of dclPortMarkers) {
    if (!livePortIds.has(id)) {
      dclPortsLayer.removeLayer(marker);
      dclPortMarkers.delete(id);
    }
  }
}

function syncDisneyParks() {
  DISNEY_PARKS.forEach((park) => {
    let marker = disneyParkMarkers.get(park.id);
    if (!marker) {
      marker = L.marker([park.latitude, park.longitude], {
        icon: parkMarkerIcon(park),
        zIndexOffset: -500
      }).addTo(parksLayer);
      disneyParkMarkers.set(park.id, marker);
    } else {
      marker.setLatLng([park.latitude, park.longitude]);
    }

    marker.bindPopup(parkPopupMarkup(park));
    marker.bindTooltip(`${park.name} • ${park.resort}`);
  });
}

function removeDisneyParks() {
  for (const marker of disneyParkMarkers.values()) {
    parksLayer.removeLayer(marker);
  }
  disneyParkMarkers.clear();
  map.closePopup();
}

function setDisneyParksVisible(isVisible, { updateUrl = true } = {}) {
  parksVisible = isVisible;
  mapLayers.parks = isVisible;
  syncLayerToggleInputs();
  regionButtons
    .filter((button) => button.dataset.region === "parks")
    .forEach((button) => {
      setRegionButtonActive(button, parksVisible);
      button.setAttribute("aria-pressed", String(parksVisible));
    });

  if (parksVisible) {
    syncDisneyParks();
    applyMapLayerVisibility();
    fitRegionOnMap(getDisneyParkLatLngBounds(), { maxZoom: 4 });
    if (updateUrl) {
      updateMapUrl({ region: "parks", ship: null });
    }
    return;
  }

  removeDisneyParks();
  applyMapLayerVisibility();
  if (updateUrl) {
    updateMapUrl({ region: null });
  }
}

function toggleDisneyParks() {
  setDisneyParksVisible(!parksVisible);
}

function syncMap(ships) {
  const liveMarkerIds = new Set();

  ships.forEach((ship) => {
    const id = shipKey(ship);
    const markerCoordinate = getShipMarkerCoordinate(ship);
    if (!markerCoordinate) {
      const existing = markers.get(id);
      if (existing) {
        cancelMarkerAnimation(id);
        shipMarkersLayer.removeLayer(existing);
        markers.delete(id);
      }
      removeShipRoute(id);
      return;
    }

    liveMarkerIds.add(id);
    const plotStatus = markerCoordinate.plotStatus;
    let marker = markers.get(id);
    if (!marker) {
      marker = L.marker([markerCoordinate.latitude, markerCoordinate.longitude], {
        icon: shipMarkerIcon(plotStatus)
      }).addTo(shipMarkersLayer);

      markers.set(id, marker);
      marker.bindPopup(popupMarkup(ship));
      marker.on("click", () => {
        selectedShipMmsi = id;
        syncSailingOverlay(ship);
        syncSailingItinerary(ship);
        if (currentSnapshot) {
          renderFleet(currentSnapshot.ships);
          syncTrails(currentSnapshot.ships);
        }
        updateMapUrl({ ship: id, region: null });
      });
    } else {
      animateMarkerTo(marker, [markerCoordinate.latitude, markerCoordinate.longitude], id);
      marker.setIcon(shipMarkerIcon(plotStatus));
      if (marker.getPopup()) {
        marker.setPopupContent(popupMarkup(ship));
        marker.getPopup().update();
      } else {
        marker.bindPopup(popupMarkup(ship));
      }
    }

    marker.setOpacity(plotStatus === "estimated" ? 0.72 : 1);
    marker.bindTooltip(`${ship.name} • ${plotStatusLabel(plotStatus)}`, { direction: "top" });
    if (marker.isPopupOpen()) {
      marker.openPopup();
    }
    if (mapLayers.routes && ship.destination) {
      syncShipRoute(ship, { plotStatus });
    } else {
      removeShipRoute(id);
    }
  });

  recordPositionTrails(ships);
  syncTrails(ships);

  const selectedShip = selectedShipMmsi
    ? ships.find((ship) => shipKey(ship) === selectedShipMmsi)
    : null;
  syncSailingOverlay(selectedShip || null);
  syncSailingItinerary(selectedShip || null);

  applyMapLayerVisibility();

  if (selectedShipMmsi && markers.has(selectedShipMmsi)) {
    markers.get(selectedShipMmsi).openPopup();
  }

  for (const [id, marker] of markers) {
    if (!liveMarkerIds.has(id)) {
      cancelMarkerAnimation(id);
      shipMarkersLayer.removeLayer(marker);
      markers.delete(id);
      removeShipRoute(id);
    }
  }

  const bounds = [
    ...(getPlottedShipBounds(ships) || []),
    ...(getPortBounds(currentSnapshot?.ports) || [])
  ];
  if (bounds.length) {
    if (!hasFitMap) {
      map.fitBounds(bounds, { padding: [36, 36], maxZoom: 5 });
      hasFitMap = true;
    }
  } else {
    hasFitMap = false;
  }
}

function removeShipRoute(mmsi) {
  const id = shipKey(mmsi);
  const routeLine = routeLines.get(id);
  if (routeLine) {
    routesLayer.removeLayer(routeLine);
    routeLines.delete(id);
  }

  const portMarker = portMarkers.get(id);
  if (portMarker) {
    routesLayer.removeLayer(portMarker);
    portMarkers.delete(id);
  }
}

function syncShipRoute(ship, options = {}) {
  const id = shipKey(ship);
  const plotStatus = options.plotStatus ?? getPlotStatus(ship);
  const isEstimatedHint = plotStatus === "estimated";
  const destinationCoordinate = getDestinationCoordinate(ship.destination);

  if (!mapLayers.routes || !destinationCoordinate) {
    removeShipRoute(id);
    return;
  }

  const markerCoordinate = getShipMarkerCoordinate(ship);
  const routeShip =
    markerCoordinate
      ? { ...ship, latitude: markerCoordinate.latitude, longitude: markerCoordinate.longitude }
      : ship;

  if (routeShip.latitude == null || routeShip.longitude == null) {
    removeShipRoute(id);
    return;
  }

  const start = [routeShip.latitude, routeShip.longitude];
  const routePoints = smoothRoutePoints(
    routeDistance(start, destinationCoordinate) < 0.08
      ? [start, destinationCoordinate]
      : buildSeaRoute(routeShip, destinationCoordinate)
  );

  const lineStyle = isEstimatedHint
    ? {
        className: "ship-route-line ship-route-line-estimated",
        color: "#a66910",
        weight: 2,
        opacity: 0.4,
        dashArray: "4 10",
        lineCap: "round",
        smoothFactor: 1
      }
    : {
        className: "ship-route-line ship-route-line-live",
        color: "#2f6f9d",
        weight: 2.25,
        opacity: 0.62,
        dashArray: "3 9",
        lineCap: "round",
        smoothFactor: 1
      };

  const portStyle = isEstimatedHint
    ? {
        className: "ship-route-port ship-route-port-estimated",
        radius: 4,
        color: "#a66910",
        weight: 1.5,
        fillColor: "#fff8ef",
        fillOpacity: 0.8
      }
    : {
        className: "ship-route-port ship-route-port-live",
        radius: 4,
        color: "#2f6f9d",
        weight: 1.5,
        fillColor: "#ffffff",
        fillOpacity: 0.86
      };

  let routeLine = routeLines.get(id);
  if (!routeLine) {
    routeLine = L.polyline(routePoints, lineStyle).addTo(routesLayer);
    routeLines.set(id, routeLine);
  } else {
    routeLine.setStyle(lineStyle);
    routeLine.setLatLngs(routePoints);
    if (!routesLayer.hasLayer(routeLine)) {
      routeLine.addTo(routesLayer);
    }
  }

  let portMarker = portMarkers.get(id);
  if (!portMarker) {
    portMarker = L.circleMarker(destinationCoordinate, portStyle).addTo(routesLayer);
    portMarkers.set(id, portMarker);
  } else {
    portMarker.setStyle(portStyle);
    portMarker.setLatLng(destinationCoordinate);
    if (!routesLayer.hasLayer(portMarker)) {
      portMarker.addTo(routesLayer);
    }
  }

  const routeLabel = isEstimatedHint ? `${ship.name} toward ${ship.destination} (estimated)` : `${ship.name} to ${ship.destination}`;
  routeLine.bindTooltip(routeLabel);
  portMarker.bindPopup(routePopupMarkup(ship));
}

function render(data) {
  const { connection, ships, ports = [] } = data;
  const cacheStatus = connection.cacheStatus ? ` (${connection.cacheStatus.replace(/-/g, " ")})` : "";
  const portStatus = ports.length ? ` • ${ports.length} DCL ports` : "";
  feedStatus.textContent = `${connection.status.replace(/_/g, " ")}${cacheStatus}`;
  feedUpdated.textContent = `${formatTime(connection.lastEventAt)}${portStatus}`;
  renderFleet(ships);
  if (parksVisible) {
    syncDisneyParks();
  }
  syncPorts(ports);
  syncMap(ships);

  if (pendingUrlShip || pendingUrlRegion) {
    applyMapUrlState();
  }
}

function hasUsefulShipData(snapshot) {
  if (!snapshot?.ships) {
    return false;
  }

  return snapshot.ships.some(
    (ship) =>
      ship.latitude !== null ||
      ship.longitude !== null ||
      Boolean(ship.destination) ||
      Boolean(ship.lastSeen)
  );
}

function shipKey(shipOrMmsi) {
  return String(typeof shipOrMmsi === "object" ? shipOrMmsi.mmsi : shipOrMmsi);
}

function hasCoordinatePair(ship) {
  return ship.latitude !== null && ship.latitude !== undefined
    && ship.longitude !== null && ship.longitude !== undefined;
}

function timestampMs(value) {
  const time = value ? new Date(value).getTime() : Number.NaN;
  return Number.isFinite(time) ? time : null;
}

function shouldCarryPreviousPosition(previousShip, nextShip) {
  if (hasCoordinatePair(nextShip)) {
    return false;
  }

  const previousLastSeen = timestampMs(previousShip.lastSeen);
  const nextLastSeen = timestampMs(nextShip.lastSeen);
  return previousLastSeen === null || nextLastSeen === null || nextLastSeen <= previousLastSeen;
}

function mergeShips(previousShip, nextShip) {
  if (!previousShip) {
    return nextShip;
  }
  const carryPreviousPosition = shouldCarryPreviousPosition(previousShip, nextShip);

  return {
    ...previousShip,
    ...nextShip,
    destination: nextShip.destination || previousShip.destination,
    eta: nextShip.eta || previousShip.eta,
    latitude: carryPreviousPosition ? previousShip.latitude : nextShip.latitude ?? null,
    longitude: carryPreviousPosition ? previousShip.longitude : nextShip.longitude ?? null,
    course: carryPreviousPosition ? previousShip.course : nextShip.course ?? null,
    heading: carryPreviousPosition ? previousShip.heading : nextShip.heading ?? null,
    speedKnots: carryPreviousPosition ? previousShip.speedKnots : nextShip.speedKnots ?? null,
    navigationStatus: nextShip.navigationStatus ?? previousShip.navigationStatus,
    lastSeen: nextShip.lastSeen || previousShip.lastSeen,
    sourceMessageType: nextShip.sourceMessageType || previousShip.sourceMessageType,
    vesselArea: nextShip.vesselArea || previousShip.vesselArea,
    currentDraughtMeters: nextShip.currentDraughtMeters ?? previousShip.currentDraughtMeters,
    callsign: nextShip.callsign || previousShip.callsign,
    aisType: nextShip.aisType || previousShip.aisType,
    aisFlag: nextShip.aisFlag || previousShip.aisFlag,
    lastPort: nextShip.lastPort || previousShip.lastPort,
    lastPortDeparture: nextShip.lastPortDeparture || previousShip.lastPortDeparture,
    detailsUrl: nextShip.detailsUrl || previousShip.detailsUrl,
    activeSailing: nextShip.activeSailing || previousShip.activeSailing || null
  };
}

function mergeSnapshots(previousSnapshot, nextSnapshot) {
  if (!previousSnapshot) {
    if (hasUsefulShipData(nextSnapshot)) {
      return nextSnapshot;
    }

    return {
      ...nextSnapshot,
      connection: {
        ...nextSnapshot.connection,
        status: "searching_for_scraped_updates"
      }
    };
  }

  const previousShips = new Map(previousSnapshot.ships.map((ship) => [shipKey(ship), ship]));
  const ships = nextSnapshot.ships.map((ship) => mergeShips(previousShips.get(shipKey(ship)), ship));
  const hasFreshEvent = Boolean(nextSnapshot.connection.lastEventAt);
  const hasCachedUsefulData = hasUsefulShipData(previousSnapshot);

  return {
    connection: {
      ...nextSnapshot.connection,
      status: hasFreshEvent
        ? nextSnapshot.connection.status
        : hasCachedUsefulData
          ? "cached"
          : "searching_for_scraped_updates",
      lastEventAt: nextSnapshot.connection.lastEventAt || previousSnapshot.connection.lastEventAt,
      lastError: hasFreshEvent ? nextSnapshot.connection.lastError : previousSnapshot.connection.lastError
    },
    ships,
    ports: nextSnapshot.ports?.length ? nextSnapshot.ports : previousSnapshot.ports || []
  };
}

function persistSnapshot(data) {
  currentSnapshot = data;
  if (hasUsefulShipData(data) || data?.ports?.length) {
    localStorage.setItem(SNAPSHOT_STORAGE_KEY, JSON.stringify(data));
  }
}

function hydrateSnapshot() {
  const stored = localStorage.getItem(SNAPSHOT_STORAGE_KEY);
  if (!stored) {
    return null;
  }

  try {
    return JSON.parse(stored);
  } catch {
    return null;
  }
}

async function loadSnapshot() {
  const response = await fetch("/api/ships");
  if (!response.ok) {
    throw new Error(`API returned ${response.status}`);
  }

  let data = await response.json();
  const shouldTryLiveRefresh =
    !hasUsefulShipData(data) &&
    (data?.connection?.cacheStatus === "miss" ||
      data?.connection?.status === "awaiting_cache_seed");

  if (shouldTryLiveRefresh) {
    try {
      const refreshResponse = await fetch("/api/refresh-ships");
      if (refreshResponse.ok) {
        const refreshed = await refreshResponse.json();
        if (hasUsefulShipData(refreshed)) {
          data = refreshed;
        }
      }
    } catch {
      // Keep the cache response when manual warming is unavailable or protected.
    }
  }

  const merged = mergeSnapshots(currentSnapshot, data);
  persistSnapshot(merged);
  render(merged);
}

async function refreshSnapshot() {
  try {
    await loadSnapshot();
  } catch (error) {
    feedStatus.textContent = "refresh failed";
    shipList.innerHTML = `<sl-alert variant="danger" open>Unable to load fleet data. ${escapeHtml(error.message)}</sl-alert>`;
  } finally {
    scheduleNextRefresh();
  }
}

function scheduleNextRefresh() {
  if (refreshTimer) {
    clearTimeout(refreshTimer);
  }

  const delay = hasUsefulShipData(currentSnapshot) ? POLL_INTERVAL_MS : COLD_START_RETRY_MS;
  refreshTimer = setTimeout(() => {
    refreshSnapshot();
  }, delay);
}

refreshSnapshot().catch((error) => {
  shipList.innerHTML = `<sl-alert variant="danger" open>Unable to load fleet data. ${escapeHtml(error.message)}</sl-alert>`;
});

const cachedSnapshot = hydrateSnapshot();
if (cachedSnapshot) {
  currentSnapshot = cachedSnapshot;
  render(cachedSnapshot);
}

map.on("zoomend", updateWaterWaveVisibility);
reducedMotionQuery.addEventListener("change", () => {
  markerSlideFrames.forEach((frameId, mmsi) => {
    cancelAnimationFrame(frameId);
    const marker = markers.get(mmsi);
    if (!marker) {
      return;
    }

    const ship = currentSnapshot?.ships?.find((item) => shipKey(item) === mmsi);
    const coordinate = getShipMarkerCoordinate(ship);
    if (coordinate) {
      marker.setLatLng([coordinate.latitude, coordinate.longitude]);
    }
  });
  markerSlideFrames.clear();
});

renderWaterWaves();
applyMapLayerVisibility();

if (pendingUrlShip || pendingUrlRegion) {
  if (cachedSnapshot) {
    applyMapUrlState();
  } else {
    updateMapUrl(readMapUrlState(), { replace: true });
  }
}
