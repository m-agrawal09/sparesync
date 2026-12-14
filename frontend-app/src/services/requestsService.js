import { isSupabaseConfigured, supabase } from '../lib/supabaseClient';
import {
  MOCK_ORGANIZATIONS,
  MOCK_URGENT_REQUESTS,
  STORAGE_KEYS,
  createUuid,
  ensureMockSeedData,
  readMockStore,
  writeMockStore,
} from './mockStore';

const localSubscribers = new Set();
let channel = null;

if (typeof window !== 'undefined' && 'BroadcastChannel' in window) {
  channel = new BroadcastChannel('sparesync_urgent_requests');
  channel.onmessage = () => {
    localSubscribers.forEach((cb) => cb());
  };
}

function notifyLocalSubscribers() {
  localSubscribers.forEach((cb) => cb());
  if (channel) {
    channel.postMessage({ type: 'urgent_requests_updated' });
  }
}

/**
 * List urgent / line-down spare requests ordered newest first.
 */
export async function listUrgentRequests() {
  if (isSupabaseConfigured) {
    const { data, error } = await supabase
      .from('urgent_requests')
      .select('*, requester:organizations!requester_org_id(*)')
      .order('created_at', { ascending: false });
    if (error) throw error;
    return data || [];
  }

  ensureMockSeedData();
  const orgs = readMockStore(STORAGE_KEYS.ORGS, MOCK_ORGANIZATIONS);
  const requests = readMockStore(STORAGE_KEYS.REQUESTS, MOCK_URGENT_REQUESTS);
  const orgMap = new Map(orgs.map((o) => [o.id, o]));

  return [...requests]
    .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
    .map((req) => ({
      ...req,
      requester: orgMap.get(req.requester_org_id) || null,
    }));
}

/**
 * Broadcast a new urgent / line-down spare request.
 */
export async function createUrgentRequest({
  requester_org_id,
  part_query,
  category,
  qty_needed = 1,
  is_line_down = false,
}) {
  const payload = {
    requester_org_id,
    part_query: String(part_query || '').trim(),
    category: String(category || 'Bearings').trim(),
    qty_needed: Math.max(1, Number.parseInt(qty_needed, 10) || 1),
    is_line_down: Boolean(is_line_down),
    status: 'open',
  };

  if (!payload.part_query) {
    throw new Error('Part query is required.');
  }

  if (isSupabaseConfigured) {
    const { data, error } = await supabase
      .from('urgent_requests')
      .insert([payload])
      .select('*, requester:organizations!requester_org_id(*)')
      .single();
    if (error) throw error;
    return data;
  }

  ensureMockSeedData();
  const requests = readMockStore(STORAGE_KEYS.REQUESTS, MOCK_URGENT_REQUESTS);
  const created = {
    id: createUuid(),
    ...payload,
    created_at: new Date().toISOString(),
  };
  requests.unshift(created);
  writeMockStore(STORAGE_KEYS.REQUESTS, requests);
  notifyLocalSubscribers();
  return created;
}

/**
 * Update the status of an urgent request ('open' | 'matched' | 'fulfilled').
 */
export async function updateUrgentRequestStatus(requestId, status) {
  if (!['open', 'matched', 'fulfilled'].includes(status)) {
    throw new Error(`Invalid urgent request status: ${status}`);
  }

  if (isSupabaseConfigured) {
    const { data, error } = await supabase
      .from('urgent_requests')
      .update({ status })
      .eq('id', requestId)
      .select()
      .maybeSingle();
    if (error) throw error;
    return data;
  }

  ensureMockSeedData();
  const requests = readMockStore(STORAGE_KEYS.REQUESTS, MOCK_URGENT_REQUESTS);
  const idx = requests.findIndex((r) => r.id === requestId);
  if (idx === -1) throw new Error('Urgent request not found.');
  requests[idx] = { ...requests[idx], status };
  writeMockStore(STORAGE_KEYS.REQUESTS, requests);
  notifyLocalSubscribers();
  return requests[idx];
}

/**
 * Subscribe to live urgent request updates via Supabase Realtime (or local fallback).
 */
export function subscribeToUrgentRequests(onChange) {
  if (isSupabaseConfigured) {
    const realtimeChannel = supabase
      .channel('urgent_requests_feed')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'urgent_requests' },
        (payload) => onChange(payload)
      )
      .subscribe();

    return () => {
      supabase.removeChannel(realtimeChannel);
    };
  }

  localSubscribers.add(onChange);
  return () => {
    localSubscribers.delete(onChange);
  };
}
