export const MOCK_ORGANIZATIONS = [
  {
    id: '11111111-1111-4111-8111-111111111101',
    owner_id: 'demo-factory-owner',
    name: 'Vidarbha Precision Gears Pvt Ltd',
    role: 'factory',
    industrial_zone: 'Hingna MIDC',
    lat: 21.1142,
    lng: 78.9834,
    phone: '+91 98230 11201',
    is_verified: true,
    created_at: '2026-12-01T08:00:00Z',
  },
  {
    id: '11111111-1111-4111-8111-111111111102',
    owner_id: 'demo-dealer-owner',
    name: 'Nagpur Industrial Bearings & Drives',
    role: 'dealer',
    industrial_zone: 'Hingna MIDC',
    lat: 21.1198,
    lng: 78.9912,
    phone: '+91 98230 11202',
    is_verified: true,
    created_at: '2026-12-01T08:05:00Z',
  },
  {
    id: '11111111-1111-4111-8111-111111111103',
    owner_id: 'demo-mihan-dealer',
    name: 'MIHAN Automation & Pneumatics Hub',
    role: 'dealer',
    industrial_zone: 'MIHAN SEZ',
    lat: 21.0564,
    lng: 79.0375,
    phone: '+91 98230 11203',
    is_verified: true,
    created_at: '2026-12-01T08:10:00Z',
  },
  {
    id: '11111111-1111-4111-8111-111111111104',
    owner_id: 'demo-butibori-factory',
    name: 'Butibori Agro-Packaging Works',
    role: 'factory',
    industrial_zone: 'Butibori MIDC',
    lat: 20.9235,
    lng: 78.9968,
    phone: '+91 98230 11204',
    is_verified: true,
    created_at: '2026-12-01T08:15:00Z',
  },
  {
    id: '11111111-1111-4111-8111-111111111105',
    owner_id: 'demo-repair-owner',
    name: 'Apex Spindle & PLC Repair Center',
    role: 'repair_shop',
    industrial_zone: 'Butibori MIDC',
    lat: 20.931,
    lng: 79.0085,
    phone: '+91 98230 11205',
    is_verified: false,
    created_at: '2026-12-01T08:20:00Z',
  },
];

export const MOCK_SPARE_PARTS = [
  {
    id: '22222222-2222-4222-8222-222222222201',
    org_id: '11111111-1111-4111-8111-111111111102',
    part_name: 'SKF Deep Groove Ball Bearing 6205-2RS',
    part_number: 'SKF-6205-2RS1',
    category: 'Bearings',
    aliases: ['6205 bearing', '25x52x15 sealed bearing', '6205-2RS'],
    quantity: 42,
    unit_price: 460,
    updated_at: '2026-12-10T09:00:00Z',
  },
  {
    id: '22222222-2222-4222-8222-222222222202',
    org_id: '11111111-1111-4111-8111-111111111102',
    part_name: 'FAG Cylindrical Roller Bearing NU 208',
    part_number: 'FAG-NU208-E-XL',
    category: 'Bearings',
    aliases: ['NU208', '40x80x18 roller bearing'],
    quantity: 14,
    unit_price: 2150,
    updated_at: '2026-12-10T09:05:00Z',
  },
  {
    id: '22222222-2222-4222-8222-222222222203',
    org_id: '11111111-1111-4111-8111-111111111101',
    part_name: 'TIMKEN Tapered Roller Bearing 30207',
    part_number: 'TMK-30207',
    category: 'Bearings',
    aliases: ['30207 cone cup', '35mm taper bearing'],
    quantity: 8,
    unit_price: 1380,
    updated_at: '2026-12-10T09:10:00Z',
  },
  {
    id: '22222222-2222-4222-8222-222222222204',
    org_id: '11111111-1111-4111-8111-111111111105',
    part_name: 'NTN Pillow Block Bearing UCP 206',
    part_number: 'NTN-UCP206',
    category: 'Bearings',
    aliases: ['UCP206', '30mm plummer block'],
    quantity: 11,
    unit_price: 1120,
    updated_at: '2026-12-10T09:15:00Z',
  },
  {
    id: '22222222-2222-4222-8222-222222222205',
    org_id: '11111111-1111-4111-8111-111111111103',
    part_name: 'Omron Inductive Proximity Sensor M12 PNP NO',
    part_number: 'E2B-M12KS04-WP-B1',
    category: 'Proximity Sensors',
    aliases: ['M12 inductive sensor', 'Omron E2B', '24VDC PNP proximity'],
    quantity: 28,
    unit_price: 1450,
    updated_at: '2026-12-10T09:20:00Z',
  },
  {
    id: '22222222-2222-4222-8222-222222222206',
    org_id: '11111111-1111-4111-8111-111111111103',
    part_name: 'Sick M18 Flush Inductive Sensor',
    part_number: 'IME18-08BPSZC0S',
    category: 'Proximity Sensors',
    aliases: ['M18 proximity', 'Sick IME18', '8mm sensor'],
    quantity: 16,
    unit_price: 2290,
    updated_at: '2026-12-10T09:25:00Z',
  },
  {
    id: '22222222-2222-4222-8222-222222222207',
    org_id: '11111111-1111-4111-8111-111111111105',
    part_name: 'Pepperl+Fuchs Capacitive Sensor M30',
    part_number: 'CJ10-30GM-E2-V1',
    category: 'Proximity Sensors',
    aliases: ['M30 capacitive', 'P+F sensor', 'hopper level sensor'],
    quantity: 5,
    unit_price: 3650,
    updated_at: '2026-12-10T09:30:00Z',
  },
  {
    id: '22222222-2222-4222-8222-222222222208',
    org_id: '11111111-1111-4111-8111-111111111101',
    part_name: 'Autonics Photoelectric Retro-Reflective Sensor',
    part_number: 'BR200-DDTN',
    category: 'Proximity Sensors',
    aliases: ['conveyor photo sensor', 'Autonics BR200'],
    quantity: 0,
    unit_price: 1780,
    updated_at: '2026-12-10T09:35:00Z',
  },
  {
    id: '22222222-2222-4222-8222-222222222209',
    org_id: '11111111-1111-4111-8111-111111111102',
    part_name: 'Fenner Classic V-Belt B-52',
    part_number: 'FEN-B52',
    category: 'V-Belts',
    aliases: ['B52 belt', '17x1320 V-belt'],
    quantity: 36,
    unit_price: 410,
    updated_at: '2026-12-10T09:40:00Z',
  },
  {
    id: '22222222-2222-4222-8222-222222222210',
    org_id: '11111111-1111-4111-8111-111111111102',
    part_name: 'Gates Hi-Power II V-Belt A-44',
    part_number: 'GAT-A44',
    category: 'V-Belts',
    aliases: ['A44 belt', 'A section belt'],
    quantity: 24,
    unit_price: 340,
    updated_at: '2026-12-10T09:45:00Z',
  },
  {
    id: '22222222-2222-4222-8222-222222222211',
    org_id: '11111111-1111-4111-8111-111111111104',
    part_name: 'Optibelt Wedge Belt SPB 1800',
    part_number: 'OPT-SPB1800',
    category: 'V-Belts',
    aliases: ['SPB1800', 'compressor belt'],
    quantity: 9,
    unit_price: 890,
    updated_at: '2026-12-10T09:50:00Z',
  },
  {
    id: '22222222-2222-4222-8222-222222222212',
    org_id: '11111111-1111-4111-8111-111111111102',
    part_name: 'ContiTech Timing Belt HTD 8M-960',
    part_number: 'CTI-8M960-30',
    category: 'V-Belts',
    aliases: ['HTD 960 8M', '30mm timing belt'],
    quantity: 7,
    unit_price: 1650,
    updated_at: '2026-12-10T09:55:00Z',
  },
  {
    id: '22222222-2222-4222-8222-222222222213',
    org_id: '11111111-1111-4111-8111-111111111103',
    part_name: 'SMC 5/2 Way Solenoid Valve 24VDC',
    part_number: 'SY5120-5LZD-01',
    category: 'Solenoid Valves',
    aliases: ['SMC SY5120', '5/2 pneumatic valve', '24V coil valve'],
    quantity: 19,
    unit_price: 3100,
    updated_at: '2026-12-10T10:00:00Z',
  },
  {
    id: '22222222-2222-4222-8222-222222222214',
    org_id: '11111111-1111-4111-8111-111111111103',
    part_name: 'Festo Manifold Solenoid Valve VUVG-L14',
    part_number: 'FES-VUVG-L14-M52',
    category: 'Solenoid Valves',
    aliases: ['Festo VUVG', '1/4 pneumatic solenoid'],
    quantity: 12,
    unit_price: 4250,
    updated_at: '2026-12-10T10:05:00Z',
  },
  {
    id: '22222222-2222-4222-8222-222222222215',
    org_id: '11111111-1111-4111-8111-111111111104',
    part_name: 'Janatics 3/2 NC Solenoid Valve 230VAC',
    part_number: 'JAN-DS245053',
    category: 'Solenoid Valves',
    aliases: ['Janatics 3/2', '230V air valve'],
    quantity: 6,
    unit_price: 1520,
    updated_at: '2026-12-10T10:10:00Z',
  },
  {
    id: '22222222-2222-4222-8222-222222222216',
    org_id: '11111111-1111-4111-8111-111111111105',
    part_name: 'ASCO Brass Steam/Water Solenoid 1/2 BSP',
    part_number: 'ASC-8210G002',
    category: 'Solenoid Valves',
    aliases: ['ASCO 8210', '1/2 inch water solenoid'],
    quantity: 4,
    unit_price: 5400,
    updated_at: '2026-12-10T10:15:00Z',
  },
  {
    id: '22222222-2222-4222-8222-222222222217',
    org_id: '11111111-1111-4111-8111-111111111103',
    part_name: 'Siemens S7-1200 CPU 1214C DC/DC/DC',
    part_number: '6ES7214-1AG40-0XB0',
    category: 'PLC Modules',
    aliases: ['S7-1200 CPU', '1214C PLC', 'Siemens 214'],
    quantity: 3,
    unit_price: 24800,
    updated_at: '2026-12-10T10:20:00Z',
  },
  {
    id: '22222222-2222-4222-8222-222222222218',
    org_id: '11111111-1111-4111-8111-111111111103',
    part_name: 'Siemens S7-1200 16DI/16DO Expansion SM 1223',
    part_number: '6ES7223-1BL32-0XB0',
    category: 'PLC Modules',
    aliases: ['SM1223', '16DI 16DO module'],
    quantity: 5,
    unit_price: 13400,
    updated_at: '2026-12-10T10:25:00Z',
  },
  {
    id: '22222222-2222-4222-8222-222222222219',
    org_id: '11111111-1111-4111-8111-111111111105',
    part_name: 'Delta DVP-14SS2 Compact PLC',
    part_number: 'DVP14SS211R',
    category: 'PLC Modules',
    aliases: ['Delta 14SS2', '8DI 6DO relay PLC'],
    quantity: 7,
    unit_price: 6850,
    updated_at: '2026-12-10T10:30:00Z',
  },
  {
    id: '22222222-2222-4222-8222-222222222220',
    org_id: '11111111-1111-4111-8111-111111111105',
    part_name: 'Allen-Bradley Micro820 20-Point Controller',
    part_number: '2080-LC20-20QBB',
    category: 'PLC Modules',
    aliases: ['Micro820', 'AB 2080 PLC'],
    quantity: 2,
    unit_price: 19200,
    updated_at: '2026-12-10T10:35:00Z',
  },
];

export const MOCK_URGENT_REQUESTS = [
  {
    id: '33333333-3333-4333-8333-333333333301',
    requester_org_id: '11111111-1111-4111-8111-111111111101',
    part_query: 'SMC SY5120 5/2 Solenoid Valve 24VDC',
    category: 'Solenoid Valves',
    qty_needed: 2,
    is_line_down: true,
    status: 'open',
    created_at: new Date(Date.now() - 18 * 60 * 1000).toISOString(),
  },
  {
    id: '33333333-3333-4333-8333-333333333302',
    requester_org_id: '11111111-1111-4111-8111-111111111104',
    part_query: 'SKF 6205-2RS Sealed Bearing',
    category: 'Bearings',
    qty_needed: 6,
    is_line_down: false,
    status: 'open',
    created_at: new Date(Date.now() - 52 * 60 * 1000).toISOString(),
  },
];

export const STORAGE_KEYS = {
  ORGS: 'sparesync_orgs_v1',
  PARTS: 'sparesync_parts_v1',
  REQUESTS: 'sparesync_requests_v1',
  BILLS: 'sparesync_bills_v1',
  ACTIVE_ORG_ID: 'sparesync_active_org_v1',
};

function cloneValue(value) {
  return JSON.parse(JSON.stringify(value));
}

export function createUuid() {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

export function readMockStore(key, fallback) {
  if (typeof localStorage === 'undefined') {
    return cloneValue(fallback);
  }
  try {
    const raw = localStorage.getItem(key);
    if (!raw) {
      localStorage.setItem(key, JSON.stringify(fallback));
      return cloneValue(fallback);
    }
    return JSON.parse(raw);
  } catch {
    return cloneValue(fallback);
  }
}

export function writeMockStore(key, value) {
  if (typeof localStorage !== 'undefined') {
    localStorage.setItem(key, JSON.stringify(value));
  }
}

export function ensureMockSeedData() {
  readMockStore(STORAGE_KEYS.ORGS, MOCK_ORGANIZATIONS);
  readMockStore(STORAGE_KEYS.PARTS, MOCK_SPARE_PARTS);
  readMockStore(STORAGE_KEYS.REQUESTS, MOCK_URGENT_REQUESTS);
  readMockStore(STORAGE_KEYS.BILLS, []);
}

export function calculateDistanceKm(lat1, lng1, lat2, lng2) {
  if (
    [lat1, lng1, lat2, lng2].some(
      (v) => typeof v !== 'number' || Number.isNaN(v)
    )
  ) {
    return null;
  }
  const toRad = (deg) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return Math.round(R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)) * 10) / 10;
}
