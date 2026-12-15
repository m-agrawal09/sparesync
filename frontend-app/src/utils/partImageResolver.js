const API_BASE_URL = process.env.REACT_APP_BACKEND_URL;

const SKU_IMAGE_RULES = [
  // Bearings
  { test: /6205|skf/i, src: "/part-images/skf-6205.jpg" },
  { test: /nu\s*208|fag|cylindrical/i, src: "/part-images/fag-nu208.jpg" },
  { test: /30207|timken|tapered/i, src: "/part-images/timken-30207.webp" },
  { test: /ucp\s*206|ntn|pillow\s*block/i, src: "/part-images/ntn-ucp206.webp" },
  { test: /flange|ucfl|ucf/i, src: "/part-images/flanged-bearing.jpg" },
  { test: /spherical|222\d+|2039/i, src: "/part-images/spherical-bearing.png" },

  // Proximity & Photoelectric Sensors
  { test: /e2b|omron|m12/i, src: "/part-images/omron-m12.jpg" },
  { test: /ime18|sick|m18/i, src: "/part-images/sick-m18.jpg" },
  { test: /cj10|pepperl|m30|capacitive/i, src: "/part-images/pf-m30.webp" },
  { test: /br200|autonics|photoelectric|retro/i, src: "/part-images/autonics-photo.jpg" },
  { test: /slot|fork|optical/i, src: "/part-images/slot-sensor.jpg" },

  // V-Belts & Timing Belts
  { test: /b-?52|fenner/i, src: "/part-images/fenner-b52.webp" },
  { test: /a-?44|gates|hi-power/i, src: "/part-images/gates-a44.jpg" },
  { test: /spb\s*1800|optibelt|wedge/i, src: "/part-images/optibelt-spb1800.webp" },
  { test: /htd|8m-?960|contitech|timing/i, src: "/part-images/contitech-htd.webp" },
  { test: /poly|serpentine|ribbed/i, src: "/part-images/poly-v-belt.webp" },

  // Solenoid Valves
  { test: /sy5120|smc/i, src: "/part-images/smc-sy5120.webp" },
  { test: /vuvg|festo|manifold/i, src: "/part-images/festo-vuvg.webp" },
  { test: /ds245053|janatics|230vac/i, src: "/part-images/janatics-230v.jpg" },
  { test: /8210g|asco|brass|steam/i, src: "/part-images/asco-brass.webp" },
  { test: /namur|actuator/i, src: "/part-images/valve-namur.jpg" },

  // PLC Modules
  { test: /1214c|6es7214/i, src: "/part-images/siemens-1214c.jpg" },
  { test: /sm\s*1223|6es7223|16di/i, src: "/part-images/siemens-sm1223.jpg" },
  { test: /dvp|delta|14ss2/i, src: "/part-images/delta-dvp14ss2.jpg" },
  { test: /micro820|2080-lc20|allen/i, src: "/part-images/ab-micro820.webp" },

  // Additional categories
  { test: /motor|vfd|inverter|drive/i, src: "/part-images/motor-drive.jpg" },
  { test: /seal|hydraulic|o-ring|gasket/i, src: "/part-images/hydraulic-seal.jpg" },
  { test: /bolt|nut|screw|fastener|dowel/i, src: "/part-images/fastener-kit.jpg" },
];

const CATEGORY_IMAGE_POOLS = {
  Bearings: [
    "/part-images/flanged-bearing.jpg",
    "/part-images/spherical-bearing.png",
    "/part-images/skf-6205.jpg",
    "/part-images/fag-nu208.jpg",
    "/part-images/timken-30207.webp",
    "/part-images/ntn-ucp206.webp",
  ],
  "Proximity Sensors": [
    "/part-images/slot-sensor.jpg",
    "/part-images/omron-m12.jpg",
    "/part-images/sick-m18.jpg",
    "/part-images/pf-m30.webp",
    "/part-images/autonics-photo.jpg",
  ],
  "V-Belts": [
    "/part-images/poly-v-belt.webp",
    "/part-images/fenner-b52.webp",
    "/part-images/gates-a44.jpg",
    "/part-images/optibelt-spb1800.webp",
    "/part-images/contitech-htd.webp",
  ],
  "Solenoid Valves": [
    "/part-images/valve-namur.jpg",
    "/part-images/smc-sy5120.webp",
    "/part-images/festo-vuvg.webp",
    "/part-images/janatics-230v.jpg",
    "/part-images/asco-brass.webp",
  ],
  "PLC Modules": [
    "/part-images/siemens-1214c.jpg",
    "/part-images/siemens-sm1223.jpg",
    "/part-images/delta-dvp14ss2.jpg",
    "/part-images/ab-micro820.webp",
  ],
  "Motors & Drives": ["/part-images/motor-drive.jpg"],
  "Hydraulics & Seals": ["/part-images/hydraulic-seal.jpg"],
  "Fasteners & Other": ["/part-images/fastener-kit.jpg"],
};

const ALL_FALLBACK_POOL = [
  "/part-images/flanged-bearing.jpg",
  "/part-images/slot-sensor.jpg",
  "/part-images/poly-v-belt.webp",
  "/part-images/valve-namur.jpg",
  "/part-images/motor-drive.jpg",
  "/part-images/hydraulic-seal.jpg",
  "/part-images/fastener-kit.jpg",
  "/part-images/skf-6205.jpg",
  "/part-images/fag-nu208.jpg",
  "/part-images/timken-30207.webp",
  "/part-images/ntn-ucp206.webp",
  "/part-images/spherical-bearing.png",
  "/part-images/omron-m12.jpg",
  "/part-images/sick-m18.jpg",
  "/part-images/pf-m30.webp",
  "/part-images/autonics-photo.jpg",
  "/part-images/fenner-b52.webp",
  "/part-images/gates-a44.jpg",
  "/part-images/optibelt-spb1800.webp",
  "/part-images/contitech-htd.webp",
  "/part-images/smc-sy5120.webp",
  "/part-images/festo-vuvg.webp",
  "/part-images/janatics-230v.jpg",
  "/part-images/asco-brass.webp",
  "/part-images/siemens-1214c.jpg",
  "/part-images/siemens-sm1223.jpg",
  "/part-images/delta-dvp14ss2.jpg",
  "/part-images/ab-micro820.webp",
];

function stableHash(str) {
  let hash = 0;
  for (let i = 0; i < str.length; i += 1) {
    hash = (hash * 31 + str.charCodeAt(i)) >>> 0;
  }
  return hash;
}

const LEGACY_POSTER_RE =
  /^\/part-images\/(bearings|proximity-sensors|v-belts|solenoid-valves|plc-modules)\.jpg$/i;

/**
 * Resolve a distinct real product photograph URL for each spare part card.
 */
export function resolvePartImage(part) {
  if (!part) return null;

  const images = Array.isArray(part.images) ? part.images : [];
  if (images.length > 0 && API_BASE_URL) {
    return `${API_BASE_URL}/api/upload/${images[0]}`;
  }
  if (part.image_url && !LEGACY_POSTER_RE.test(String(part.image_url).trim())) {
    return part.image_url;
  }

  const identityText = `${part.part_number || ""} ${part.part_name || part.address || ""}`;
  for (const rule of SKU_IMAGE_RULES) {
    if (rule.test.test(identityText)) {
      return rule.src;
    }
  }

  const pool = CATEGORY_IMAGE_POOLS[part.category] || ALL_FALLBACK_POOL;
  const key = `${part.id || part._id || ""}|${part.part_number || ""}|${
    part.part_name || part.address || ""
  }`;
  return pool[stableHash(key) % pool.length];
}

/**
 * Assign a unique product photo URL to every visible part in a list so
 * neighboring cards never share fallback images even across custom entries.
 */
export function buildUniquePartImageMap(items = []) {
  const usedFallbackImages = new Set();
  const map = new Map();

  items.forEach((item, index) => {
    const key = item.id || item._id || `idx-${index}`;
    const resolved = resolvePartImage(item);

    if (!resolved || !resolved.startsWith("/part-images/")) {
      map.set(key, resolved);
      return;
    }

    if (!usedFallbackImages.has(resolved)) {
      usedFallbackImages.add(resolved);
      map.set(key, resolved);
      return;
    }

    const categoryPool = CATEGORY_IMAGE_POOLS[item.category] || [];
    const candidate =
      categoryPool.find((src) => !usedFallbackImages.has(src)) ||
      ALL_FALLBACK_POOL.find((src) => !usedFallbackImages.has(src)) ||
      resolved;
    usedFallbackImages.add(candidate);
    map.set(key, candidate);
  });

  return map;
}
