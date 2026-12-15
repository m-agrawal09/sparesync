import React, { useEffect, useState } from "react";
import "../styles/MyBookings.css";
import { useLanguage } from "./LanguageContext";
import texts from "../translations/MyBookings";
import { isSupabaseConfigured, supabase } from "../lib/supabaseClient";
import {
  getActiveDemoOrganization,
  getOrganizationByOwner,
  listOrganizations,
} from "../services/orgService";
import {
  listBillsForOrg,
  listHoldOrdersForOrg,
} from "../services/billingService";

const PAYMENT_MODE_LABELS = {
  upi: "UPI",
  challan: "Challan / Pay on Pickup",
  gateway: "Online Gateway",
};

export default function MyBookings() {
  const { language } = useLanguage();
  const t = texts[language] || texts.en;

  const [orders, setOrders] = useState([]);
  const [bills, setBills] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    const loadBuyerOrdersAndBills = async () => {
      try {
        let org = null;
        if (isSupabaseConfigured && supabase) {
          const {
            data: { user },
          } = await supabase.auth.getUser();
          if (user?.id) {
            org = await getOrganizationByOwner(user.id);
          }
          if (!org) {
            const orgs = await listOrganizations();
            org = orgs.find((o) => o.role === "factory") || orgs[0] || null;
          }
        } else {
          org = getActiveDemoOrganization();
        }

        const currentUserId = localStorage.getItem("userId") || "demo-buyer";

        if (!org?.id && !currentUserId) {
          if (active) {
            setOrders([]);
            setBills([]);
            setLoading(false);
          }
          return;
        }

        const [holdOrders, orgBills] = await Promise.all([
          listHoldOrdersForOrg(org?.id, currentUserId),
          listBillsForOrg(org?.id, currentUserId),
        ]);

        if (!active) return;
        setOrders(
          holdOrders.filter(
            (o) =>
              (org?.id && o.buyer_org_id === org.id) ||
              (currentUserId && o.buyer_user_id === currentUserId)
          )
        );
        setBills(
          orgBills.filter(
            (b) =>
              (org?.id && b.buyer_org_id === org.id) ||
              (currentUserId && b.buyer_user_id === currentUserId)
          )
        );
      } catch (err) {
        console.error("Failed to load part requests/bills:", err);
        if (active) setError(t.error);
      } finally {
        if (active) setLoading(false);
      }
    };

    loadBuyerOrdersAndBills();
    return () => {
      active = false;
    };
  }, [t.error]);

  if (loading) return <p className="bookings-loading">{t.loading}</p>;
  if (error) return <p className="bookings-error">{error}</p>;
  if (orders.length === 0 && bills.length === 0) {
    return <p className="bookings-empty">{t.noBookings}</p>;
  }

  return (
    <div className="bookings-container">
      <h3 className="bookings-title">{t.myBookings}</h3>

      {orders.length > 0 && (
        <ul className="bookings-list">
          {orders.map((order) => {
            const partLabel =
              order.part?.part_name || order.part_name || t.unknown;
            const total =
              Math.round(
                Number(order.qty_needed || 1) *
                  Number(order.unit_price || 0) *
                  100
              ) / 100;
            const badgeClass =
              order.status === "billed"
                ? "confirmed"
                : order.status === "cancelled"
                ? "cancelled"
                : "pending";

            return (
              <li key={order.id} className="booking-card">
                <p>
                  <strong>{t.address}</strong> {partLabel}
                  {order.part_number ? ` (${order.part_number})` : ""}
                </p>
                {order.seller?.name && (
                  <p>
                    <strong>Supplier:</strong> {order.seller.name} (
                    {order.seller.industrial_zone})
                  </p>
                )}
                <p>
                  <strong>{t.slotsBooked}</strong> {order.qty_needed} •{" "}
                  <strong>Urgency:</strong>{" "}
                  {order.urgency === "line_down" ? "Line Down" : "Standard"}
                </p>
                <p>
                  <strong>Payment Mode:</strong>{" "}
                  {PAYMENT_MODE_LABELS[order.payment_mode] ||
                    order.payment_mode}
                </p>
                <p>
                  <strong>Estimated Total:</strong> ₹{total}
                </p>
                <p className={`booking-status ${badgeClass}`}>
                  <strong>{t.status}</strong> {order.status}
                </p>
              </li>
            );
          })}
        </ul>
      )}

      {bills.length > 0 && (
        <>
          <h3 className="bookings-title">Generated Bills / Challans</h3>
          <ul className="bookings-list">
            {bills.map((bill) => {
              const badgeClass =
                bill.status === "paid" || bill.status === "completed"
                  ? "confirmed"
                  : bill.status === "cancelled"
                  ? "cancelled"
                  : "pending";
              return (
                <li key={bill.id} className="booking-card">
                  <p>
                    <strong>Part:</strong>{" "}
                    {bill.part?.part_name || bill.part_id}
                  </p>
                  <p>
                    <strong>Seller:</strong>{" "}
                    {bill.seller?.name || bill.seller_org_id}
                  </p>
                  <p>
                    <strong>Qty Billed:</strong> {bill.qty_billed}
                  </p>
                  <p>
                    <strong>Payment Mode:</strong>{" "}
                    {PAYMENT_MODE_LABELS[bill.payment_mode] ||
                      bill.payment_mode}
                  </p>
                  <p>
                    <strong>{t.totalPaid}</strong> ₹{bill.total_amount}
                  </p>
                  <p className={`booking-status ${badgeClass}`}>
                    <strong>{t.status}</strong> {bill.status}
                  </p>
                </li>
              );
            })}
          </ul>
        </>
      )}
    </div>
  );
}
