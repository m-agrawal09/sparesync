import { isSupabaseConfigured, supabase } from '../lib/supabaseClient';
import {
  MOCK_ORGANIZATIONS,
  STORAGE_KEYS,
  createUuid,
  ensureMockSeedData,
  readMockStore,
  writeMockStore,
} from './mockStore';

/**
 * List all registered organizations in the industrial grid.
 */
export async function listOrganizations() {
  if (isSupabaseConfigured) {
    const { data, error } = await supabase
      .from('organizations')
      .select('*')
      .order('created_at', { ascending: true });
    if (error) throw error;
    return data || [];
  }

  ensureMockSeedData();
  return readMockStore(STORAGE_KEYS.ORGS, MOCK_ORGANIZATIONS);
}

/**
 * Fetch a single organization by ID.
 */
export async function getOrganizationById(orgId) {
  if (!orgId) return null;
  if (isSupabaseConfigured) {
    const { data, error } = await supabase
      .from('organizations')
      .select('*')
      .eq('id', orgId)
      .maybeSingle();
    if (error) throw error;
    return data;
  }

  const orgs = await listOrganizations();
  return orgs.find((org) => org.id === orgId) || null;
}

/**
 * Fetch the organization owned by a Supabase auth user ID.
 */
export async function getOrganizationByOwner(ownerId) {
  if (!ownerId) return null;
  if (isSupabaseConfigured) {
    const { data, error } = await supabase
      .from('organizations')
      .select('*')
      .eq('owner_id', ownerId)
      .maybeSingle();
    if (error) throw error;
    return data;
  }

  const orgs = await listOrganizations();
  return orgs.find((org) => org.owner_id === ownerId) || null;
}

/**
 * Create a new organization profile (Factory, Dealer, or Repair Shop).
 */
export async function createOrganization(payload) {
  const cleanPayload = {
    owner_id: payload.owner_id || null,
    name: String(payload.name || '').trim(),
    role: payload.role,
    industrial_zone: payload.industrial_zone,
    lat: Number(payload.lat),
    lng: Number(payload.lng),
    phone: String(payload.phone || '').trim(),
    is_verified: Boolean(payload.is_verified),
  };

  if (isSupabaseConfigured) {
    const { data, error } = await supabase
      .from('organizations')
      .insert([cleanPayload])
      .select()
      .single();
    if (error) throw error;
    return data;
  }

  ensureMockSeedData();
  const orgs = readMockStore(STORAGE_KEYS.ORGS, MOCK_ORGANIZATIONS);
  const created = {
    id: createUuid(),
    ...cleanPayload,
    owner_id: cleanPayload.owner_id || createUuid(),
    created_at: new Date().toISOString(),
  };
  orgs.push(created);
  writeMockStore(STORAGE_KEYS.ORGS, orgs);
  setActiveDemoOrganization(created.id);
  return created;
}

/**
 * Update an existing organization profile.
 */
export async function updateOrganization(orgId, updates) {
  if (isSupabaseConfigured) {
    const { data, error } = await supabase
      .from('organizations')
      .update(updates)
      .eq('id', orgId)
      .select()
      .single();
    if (error) throw error;
    return data;
  }

  ensureMockSeedData();
  const orgs = readMockStore(STORAGE_KEYS.ORGS, MOCK_ORGANIZATIONS);
  const idx = orgs.findIndex((o) => o.id === orgId);
  if (idx === -1) throw new Error('Organization not found.');
  orgs[idx] = { ...orgs[idx], ...updates };
  writeMockStore(STORAGE_KEYS.ORGS, orgs);
  return orgs[idx];
}

/**
 * Get the active organization when running in local mock fallback mode.
 */
export function getActiveDemoOrganization() {
  ensureMockSeedData();
  const orgs = readMockStore(STORAGE_KEYS.ORGS, MOCK_ORGANIZATIONS);
  const savedId =
    typeof localStorage !== 'undefined'
      ? localStorage.getItem(STORAGE_KEYS.ACTIVE_ORG_ID)
      : null;
  return orgs.find((o) => o.id === savedId) || orgs[0] || null;
}

/**
 * Persist the active organization ID in local mock fallback mode.
 */
export function setActiveDemoOrganization(orgId) {
  if (typeof localStorage === 'undefined') return;
  if (orgId) {
    localStorage.setItem(STORAGE_KEYS.ACTIVE_ORG_ID, orgId);
  } else {
    localStorage.removeItem(STORAGE_KEYS.ACTIVE_ORG_ID);
  }
}
