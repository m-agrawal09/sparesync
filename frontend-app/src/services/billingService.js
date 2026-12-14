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
import { createUrgentRequest, updateUrgentRequestStatus } from './requestsService';

const HOLD_ORDERS_KEY = 'sparesync_hold_orders_v1';

const DEFAULT_MOCK_HOLD_ORDERS = [
  {
    id: '44444444-4444-4444-8444-444444444401',
    seller_org_id: '11111111-1111-4111-8111-111111111101',
    buyer_org_id: '11111111-1111-4111-8111-111111111104',
    part_id: '22222222-2222-4222-8222-222222222203',
    part_name: 'TIMKEN Tapered Roller Bearing 30207',
    part_number: 'TMK-30207',
    category: 'Bearings',
    unit_price: 1380,
    qty_needed: 2,
    urgency: 'line_down',
    from_time: '2026-12-14T16:00',
    to_time: '2026-12-15T16:00',
    machine_id: 'LINE-2-GEARBOX',
    payment_mode: 'challan',
    payment_ref: '',
    status: 'pending',
    urgent_request_id: null,
    bill_id: null,
    created_at: '2026-12-14T10:30:00Z',
  },
];

function hydrateHoldOrders(orders) {
  const orgs = readMockStore(STORAGE_KEYS.ORGS, MOCK_ORGANIZATIONS);
  const parts = readMockStore(STORAGE_KEYS.PARTS, MOCK_SPARE_PARTS);
  const orgMap = new Map(orgs.map((o) => [o.id, o]));
  const partMap = new Map(parts.map((p) => [p.id, p]));

  return orders.map((order) => {
    const part = partMap.get(order.part_id) || null;
    return {
      ...order,
      seller: orgMap.get(order.seller_org_id) || null,
      buyer: orgMap.get(order.buyer_org_id) || null,
      part: part
        ? {
            id: part.id,
            part_name: part.part_name,
            part_number: part.part_number,
            category: part.category,
            unit_price: part.unit_price,
            is_available: Number(part.quantity) > 0,
          }
        : null,
    };
  });
}

/**
 * Create a pending hold / request order without deducting seller stock yet.
 * Stock is deducted only when the seller approves and generates the bill/challan.
 */
export async function createPendingHoldOrder({
  sellerOrgId,
  buyerOrgId,
  buyerUserId = null,
  partId,
  partName,
  partNumber,
  category,
  unitPrice,
  qtyNeeded,
  urgency = 'standard',
  fromTime = '',
  toTime = '',
  machineId = '',
  paymentMode = 'upi',
}) {
  const qty = Math.max(1, Number.parseInt(qtyNeeded, 10) || 1);
  const cleanUrgency = urgency === 'line_down' ? 'line_down' : 'standard';
  const cleanMode = ['upi', 'challan', 'gateway'].includes(paymentMode)
    ? paymentMode
    : 'upi';

  let urgentReq = null;
  try {
    urgentReq = await createUrgentRequest({
      requester_org_id: buyerOrgId,
      part_query: `${partName || 'Spare Part'}${partNumber ? ` (${partNumber})` : ''}`,
      category: category || 'Bearings',
      qty_needed: qty,
      is_line_down: cleanUrgency === 'line_down',
    });
  } catch (err) {
    console.warn('Could not sync urgent request broadcast:', err);
  }

  ensureMockSeedData();
  const orders = readMockStore(HOLD_ORDERS_KEY, DEFAULT_MOCK_HOLD_ORDERS);
  const created = {
    id: createUuid(),
    seller_org_id: sellerOrgId,
    buyer_org_id: buyerOrgId,
    buyer_user_id: buyerUserId || null,
    part_id: partId,
    part_name: String(partName || '').trim(),
    part_number: String(partNumber || '').trim(),
    category: String(category || 'Bearings').trim(),
    unit_price: Number(unitPrice) || 0,
    qty_needed: qty,
    urgency: cleanUrgency,
    from_time: fromTime,
    to_time: toTime,
    machine_id: String(machineId || '').trim(),
    payment_mode: cleanMode,
    payment_ref: '',
    status: 'pending',
    urgent_request_id: urgentReq?.id || null,
    bill_id: null,
    created_at: new Date().toISOString(),
  };

  orders.unshift(created);
  writeMockStore(HOLD_ORDERS_KEY, orders);
  return created;
}

/**
 * Update selected payment mode and payment/challan reference on a pending hold order.
 */
export async function updateHoldOrderCheckout(orderId, { paymentMode, paymentRef }) {
  const cleanMode = ['upi', 'challan', 'gateway'].includes(paymentMode)
    ? paymentMode
    : 'upi';

  const orders = readMockStore(HOLD_ORDERS_KEY, DEFAULT_MOCK_HOLD_ORDERS);
  const idx = orders.findIndex((o) => o.id === orderId);
  if (idx === -1) return null;

  orders[idx] = {
    ...orders[idx],
    payment_mode: cleanMode,
    payment_ref: String(paymentRef || '').trim(),
  };
  writeMockStore(HOLD_ORDERS_KEY, orders);
  return orders[idx];
}

/**
 * List hold orders where `orgId` is either buyer or seller.
 */
export async function listHoldOrdersForOrg(orgId, userId = null) {
  if (!orgId && !userId) return [];
  ensureMockSeedData();
  const orders = readMockStore(HOLD_ORDERS_KEY, DEFAULT_MOCK_HOLD_ORDERS);
  return hydrateHoldOrders(
    orders.filter(
      (o) =>
        (orgId && (o.seller_org_id === orgId || o.buyer_org_id === orgId)) ||
        (userId && o.buyer_user_id === userId)
    )
  );
}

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
 * Seller approves a pending hold order and generates a digital bill / challan,
 * deducting `qtyBilled` atomically from `spare_parts.quantity`.
 */
export async function approveHoldOrderAndGenerateBill({
  orderId,
  sellerOrgId,
  buyerOrgId,
  partId,
  qtyBilled,
  totalAmount,
  paymentMode,
  urgentRequestId,
}) {
  const bill = await generateBillAndDeductStock({
    sellerOrgId,
    buyerOrgId,
    partId,
    qtyBilled,
    totalAmount,
    paymentMode,
  });

  const orders = readMockStore(HOLD_ORDERS_KEY, DEFAULT_MOCK_HOLD_ORDERS);
  const idx = orders.findIndex((o) => o.id === orderId);
  if (idx !== -1) {
    orders[idx] = {
      ...orders[idx],
      qty_needed: Number.parseInt(qtyBilled, 10) || orders[idx].qty_needed,
      payment_mode: paymentMode,
      status: bill.status === 'pending_pickup' ? 'challan_issued' : 'billed',
      bill_id: bill.id,
    };
    writeMockStore(HOLD_ORDERS_KEY, orders);

    if (orders[idx].buyer_user_id) {
      const bills = readMockStore(STORAGE_KEYS.BILLS, []);
      const bIdx = bills.findIndex((b) => b.id === bill.id);
      if (bIdx !== -1) {
        bills[bIdx] = { ...bills[bIdx], buyer_user_id: orders[idx].buyer_user_id };
        writeMockStore(STORAGE_KEYS.BILLS, bills);
      }
    }
  }

  if (urgentRequestId) {
    try {
      await updateUrgentRequestStatus(urgentRequestId, 'fulfilled');
    } catch (err) {
      console.warn('Failed to mark linked urgent request fulfilled:', err);
    }
  }

  return bill;
}

/**
 * List bills/challans where `orgId` is either buyer or seller.
 */
export async function listBillsForOrg(orgId, userId = null) {
  if (!orgId && !userId) return [];

  if (isSupabaseConfigured) {
    if (!orgId) return [];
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
    .filter(
      (b) =>
        (orgId && (b.seller_org_id === orgId || b.buyer_org_id === orgId)) ||
        (userId && b.buyer_user_id === userId)
    )
    .map((b) => ({
      ...b,
      seller: orgMap.get(b.seller_org_id) || null,
      buyer: orgMap.get(b.buyer_org_id) || null,
      part: partMap.get(b.part_id) || null,
    }));
}
