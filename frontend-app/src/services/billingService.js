import { isSupabaseConfigured, supabase } from '../lib/supabaseClient';
import {
  MOCK_ORGANIZATIONS,
  MOCK_SPARE_PARTS,
  STORAGE_KEYS,
  createUuid,
  ensureMockSeedData,
  readMockStore,
  writeMockStore,
} from './mockStore';

/**
 * Atomically verify stock, deduct `qtyBilled` from `spare_parts`, and create a bill record.
 */
export async function generateBillAndDeductStock({
  sellerOrgId,
  buyerOrgId,
  partId,
  qtyBilled,
  totalAmount,
  paymentMode,
}) {
  const qty = Number.parseInt(qtyBilled, 10);
  if (!qty || qty <= 0) {
    throw new Error('Quantity billed must be greater than zero.');
  }
  if (!['upi', 'challan', 'gateway'].includes(paymentMode)) {
    throw new Error(`Invalid payment mode: ${paymentMode}`);
  }
  if (sellerOrgId === buyerOrgId) {
    throw new Error('Buyer and seller organizations must be different.');
  }

  if (isSupabaseConfigured) {
    const { data, error } = await supabase.rpc(
      'generate_bill_and_deduct_stock',
      {
        p_seller_org_id: sellerOrgId,
        p_buyer_org_id: buyerOrgId,
        p_part_id: partId,
        p_qty_billed: qty,
        p_total_amount: Number(totalAmount),
        p_payment_mode: paymentMode,
      }
    );
    if (error) throw error;
    return data;
  }

  ensureMockSeedData();
  const parts = readMockStore(STORAGE_KEYS.PARTS, MOCK_SPARE_PARTS);
  const bills = readMockStore(STORAGE_KEYS.BILLS, []);
  const partIdx = parts.findIndex(
    (p) => p.id === partId && p.org_id === sellerOrgId
  );

  if (partIdx === -1) {
    throw new Error('Spare part not found for seller organization.');
  }
  const part = parts[partIdx];
  if (Number(part.quantity) < qty) {
    throw new Error('Insufficient stock available for this reservation.');
  }

  parts[partIdx] = {
    ...part,
    quantity: Number(part.quantity) - qty,
    updated_at: new Date().toISOString(),
  };
  writeMockStore(STORAGE_KEYS.PARTS, parts);

  const computedTotal =
    typeof totalAmount === 'number' && !Number.isNaN(totalAmount)
      ? Math.round(totalAmount * 100) / 100
      : Math.round(Number(part.unit_price) * qty * 100) / 100;

  const bill = {
    id: createUuid(),
    seller_org_id: sellerOrgId,
    buyer_org_id: buyerOrgId,
    part_id: partId,
    qty_billed: qty,
    total_amount: computedTotal,
    payment_mode: paymentMode,
    status: paymentMode === 'challan' ? 'pending_pickup' : 'paid',
    created_at: new Date().toISOString(),
  };
  bills.unshift(bill);
  writeMockStore(STORAGE_KEYS.BILLS, bills);
  return bill;
}

/**
 * List bills/challans where `orgId` is either buyer or seller.
 */
export async function listBillsForOrg(orgId) {
  if (!orgId) return [];

  if (isSupabaseConfigured) {
    const { data, error } = await supabase
      .from('bills')
      .select(
        '*, seller:organizations!seller_org_id(id,name,industrial_zone,phone), buyer:organizations!buyer_org_id(id,name,industrial_zone,phone), part:public_available_parts!part_id(id,part_name,part_number,category,unit_price)'
      )
      .or(`seller_org_id.eq.${orgId},buyer_org_id.eq.${orgId}`)
      .order('created_at', { ascending: false });
    if (error) throw error;
    return data || [];
  }

  ensureMockSeedData();
  const bills = readMockStore(STORAGE_KEYS.BILLS, []);
  const orgs = readMockStore(STORAGE_KEYS.ORGS, MOCK_ORGANIZATIONS);
  const parts = readMockStore(STORAGE_KEYS.PARTS, MOCK_SPARE_PARTS);
  const orgMap = new Map(orgs.map((o) => [o.id, o]));
  const partMap = new Map(parts.map((p) => [p.id, p]));

  return bills
    .filter((b) => b.seller_org_id === orgId || b.buyer_org_id === orgId)
    .map((b) => ({
      ...b,
      seller: orgMap.get(b.seller_org_id) || null,
      buyer: orgMap.get(b.buyer_org_id) || null,
      part: partMap.get(b.part_id) || null,
    }));
}
