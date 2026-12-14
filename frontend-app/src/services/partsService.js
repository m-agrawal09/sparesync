import Papa from 'papaparse';
import { isSupabaseConfigured, supabase } from '../lib/supabaseClient';
import {
  MOCK_ORGANIZATIONS,
  MOCK_SPARE_PARTS,
  STORAGE_KEYS,
  calculateDistanceKm,
  createUuid,
  ensureMockSeedData,
  readMockStore,
  writeMockStore,
} from './mockStore';

function normalizeAliases(raw) {
  if (Array.isArray(raw)) {
    return raw.map((s) => String(s).trim()).filter(Boolean);
  }
  if (typeof raw === 'string') {
    return raw
      .split(/[,;|]/)
      .map((s) => s.trim())
      .filter(Boolean);
  }
  return [];
}

/**
 * List publicly visible spare parts from `public_available_parts` (hides exact quantity).
 */
export async function listPublicAvailableParts({ buyerLat, buyerLng } = {}) {
  let rows = [];

  if (isSupabaseConfigured) {
    const { data, error } = await supabase
      .from('public_available_parts')
      .select('*')
      .order('updated_at', { ascending: false });
    if (error) throw error;
    rows = data || [];
  } else {
    ensureMockSeedData();
    const orgs = readMockStore(STORAGE_KEYS.ORGS, MOCK_ORGANIZATIONS);
    const parts = readMockStore(STORAGE_KEYS.PARTS, MOCK_SPARE_PARTS);
    const orgMap = new Map(orgs.map((o) => [o.id, o]));

    rows = parts.map((p) => {
      const org = orgMap.get(p.org_id) || {};
      return {
        id: p.id,
        org_id: p.org_id,
        org_name: org.name || 'Unknown Organization',
        org_role: org.role || 'dealer',
        industrial_zone: org.industrial_zone || 'MIDC',
        lat: org.lat,
        lng: org.lng,
        org_phone: org.phone || '',
        is_verified: Boolean(org.is_verified),
        part_name: p.part_name,
        part_number: p.part_number,
        category: p.category,
        aliases: Array.isArray(p.aliases) ? p.aliases : [],
        unit_price: Number(p.unit_price),
        is_available: Number(p.quantity) > 0,
        updated_at: p.updated_at,
      };
    });
  }

  if (typeof buyerLat === 'number' && typeof buyerLng === 'number') {
    return rows
      .map((part) => ({
        ...part,
        distance_km: calculateDistanceKm(
          buyerLat,
          buyerLng,
          Number(part.lat),
          Number(part.lng)
        ),
      }))
      .sort((a, b) => {
        if (a.is_available !== b.is_available) return a.is_available ? -1 : 1;
        return (a.distance_km ?? Infinity) - (b.distance_km ?? Infinity);
      });
  }

  return rows;
}

/**
 * Forgiving search across part_name, part_number, aliases, category, and seller zone.
 */
export async function searchPublicParts({
  query = '',
  category = 'All',
  onlyAvailable = false,
  buyerLat,
  buyerLng,
} = {}) {
  const all = await listPublicAvailableParts({ buyerLat, buyerLng });
  const tokens = query.trim().toLowerCase().split(/\s+/).filter(Boolean);

  return all.filter((part) => {
    if (onlyAvailable && !part.is_available) return false;
    if (category && category !== 'All' && part.category !== category) {
      return false;
    }
    if (!tokens.length) return true;

    const haystack = [
      part.part_name,
      part.part_number,
      part.category,
      part.org_name,
      part.industrial_zone,
      ...(Array.isArray(part.aliases) ? part.aliases : []),
    ]
      .filter(Boolean)
      .join(' ')
      .toLowerCase();

    return tokens.every((token) => haystack.includes(token));
  });
}

/**
 * Fetch private internal stock records for the owning organization.
 */
export async function listOrgInventory(orgId) {
  if (!orgId) return [];
  if (isSupabaseConfigured) {
    const { data, error } = await supabase
      .from('spare_parts')
      .select('*')
      .eq('org_id', orgId)
      .order('updated_at', { ascending: false });
    if (error) throw error;
    return data || [];
  }

  ensureMockSeedData();
  const parts = readMockStore(STORAGE_KEYS.PARTS, MOCK_SPARE_PARTS);
  return parts
    .filter((p) => p.org_id === orgId)
    .sort((a, b) => new Date(b.updated_at) - new Date(a.updated_at));
}

/**
 * Insert a new spare part into an organization's private inventory.
 */
export async function addSparePart(orgId, part) {
  const payload = {
    org_id: orgId,
    part_name: String(part.part_name || '').trim(),
    part_number: String(part.part_number || '').trim(),
    category: String(part.category || 'Bearings').trim(),
    aliases: normalizeAliases(part.aliases),
    quantity: Math.max(0, Number.parseInt(part.quantity, 10) || 0),
    unit_price: Math.max(0, Number(part.unit_price) || 0),
  };

  if (isSupabaseConfigured) {
    const { data, error } = await supabase
      .from('spare_parts')
      .insert([payload])
      .select()
      .single();
    if (error) throw error;
    return data;
  }

  ensureMockSeedData();
  const parts = readMockStore(STORAGE_KEYS.PARTS, MOCK_SPARE_PARTS);
  const created = {
    id: createUuid(),
    ...payload,
    updated_at: new Date().toISOString(),
  };
  parts.unshift(created);
  writeMockStore(STORAGE_KEYS.PARTS, parts);
  return created;
}

/**
 * Update an existing spare part owned by `orgId`.
 */
export async function updateSparePart(orgId, partId, updates) {
  const cleanUpdates = { ...updates };
  if ('aliases' in cleanUpdates) {
    cleanUpdates.aliases = normalizeAliases(cleanUpdates.aliases);
  }
  if ('quantity' in cleanUpdates) {
    cleanUpdates.quantity = Math.max(
      0,
      Number.parseInt(cleanUpdates.quantity, 10) || 0
    );
  }
  if ('unit_price' in cleanUpdates) {
    cleanUpdates.unit_price = Math.max(0, Number(cleanUpdates.unit_price) || 0);
  }

  if (isSupabaseConfigured) {
    const { data, error } = await supabase
      .from('spare_parts')
      .update(cleanUpdates)
      .eq('id', partId)
      .eq('org_id', orgId)
      .select()
      .single();
    if (error) throw error;
    return data;
  }

  ensureMockSeedData();
  const parts = readMockStore(STORAGE_KEYS.PARTS, MOCK_SPARE_PARTS);
  const idx = parts.findIndex((p) => p.id === partId && p.org_id === orgId);
  if (idx === -1) throw new Error('Spare part not found in organization inventory.');
  parts[idx] = {
    ...parts[idx],
    ...cleanUpdates,
    updated_at: new Date().toISOString(),
  };
  writeMockStore(STORAGE_KEYS.PARTS, parts);
  return parts[idx];
}

/**
 * Atomically increment or decrement internal stock quantity by `delta`.
 */
export async function adjustPartStock(orgId, partId, delta) {
  if (isSupabaseConfigured) {
    const { data: existing, error: fetchErr } = await supabase
      .from('spare_parts')
      .select('quantity')
      .eq('id', partId)
      .eq('org_id', orgId)
      .single();
    if (fetchErr) throw fetchErr;

    const nextQty = Math.max(0, Number(existing.quantity) + Number(delta));
    return updateSparePart(orgId, partId, { quantity: nextQty });
  }

  ensureMockSeedData();
  const parts = readMockStore(STORAGE_KEYS.PARTS, MOCK_SPARE_PARTS);
  const target = parts.find((p) => p.id === partId && p.org_id === orgId);
  if (!target) throw new Error('Spare part not found.');
  return updateSparePart(orgId, partId, {
    quantity: Math.max(0, Number(target.quantity) + Number(delta)),
  });
}

/**
 * Delete a spare part from an organization's inventory.
 */
export async function deleteSparePart(orgId, partId) {
  if (isSupabaseConfigured) {
    const { error } = await supabase
      .from('spare_parts')
      .delete()
      .eq('id', partId)
      .eq('org_id', orgId);
    if (error) throw error;
    return;
  }

  ensureMockSeedData();
  const parts = readMockStore(STORAGE_KEYS.PARTS, MOCK_SPARE_PARTS);
  writeMockStore(
    STORAGE_KEYS.PARTS,
    parts.filter((p) => !(p.id === partId && p.org_id === orgId))
  );
}

/**
 * Parse a CSV File/string via PapaParse and bulk-insert valid spare parts for `orgId`.
 */
export async function bulkImportCsv(orgId, csvInput) {
  const parsed = await new Promise((resolve, reject) => {
    Papa.parse(csvInput, {
      header: true,
      skipEmptyLines: true,
      transformHeader: (header) => String(header || '').replace(/^\uFEFF/, '').trim(),
      complete: (results) => {
        if (results.errors?.length) {
          reject(new Error(results.errors[0].message));
          return;
        }
        resolve(results.data || []);
      },
      error: reject,
    });
  });

  const rows = parsed
    .map((row) => ({
      org_id: orgId,
      part_name: String(row.part_name || row.PartName || row.name || '').trim(),
      part_number: String(row.part_number || row.PartNumber || row.sku || '').trim(),
      category: String(row.category || row.Category || 'Bearings').trim(),
      aliases: normalizeAliases(row.aliases || row.Aliases || ''),
      quantity: Math.max(
        0,
        Number.parseInt(row.quantity || row.Quantity || '0', 10) || 0
      ),
      unit_price: Math.max(
        0,
        Number(row.unit_price || row.UnitPrice || row.price || '0') || 0
      ),
    }))
    .filter((r) => r.part_name && r.part_number);

  if (!rows.length) {
    throw new Error(
      'No valid rows found in CSV. Expected columns: part_name, part_number, category, aliases, quantity, unit_price.'
    );
  }

  if (isSupabaseConfigured) {
    const { data, error } = await supabase
      .from('spare_parts')
      .insert(rows)
      .select();
    if (error) throw error;
    return data || [];
  }

  ensureMockSeedData();
  const parts = readMockStore(STORAGE_KEYS.PARTS, MOCK_SPARE_PARTS);
  const now = new Date().toISOString();
  const created = rows.map((r) => ({ id: createUuid(), ...r, updated_at: now }));
  writeMockStore(STORAGE_KEYS.PARTS, [...created, ...parts]);
  return created;
}
