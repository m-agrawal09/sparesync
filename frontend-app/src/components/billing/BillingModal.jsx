import React, { useState, useEffect } from "react";
import { approveHoldOrderAndGenerateBill } from "../../services/billingService";

const PAYMENT_MODES = [
  { value: "upi", label: "UPI (Immediate Settlement)" },
  { value: "challan", label: "Challan / Pay on Pickup" },
  { value: "gateway", label: "Online Gateway" },
];

export default function BillingModal({
  order,
  sellerOrg,
  availableQty,
  onClose,
  onBillGenerated,
}) {
  const [qtyBilled, setQtyBilled] = useState(
    String(order?.qty_needed || 1)
  );
  const [paymentMode, setPaymentMode] = useState(
    order?.payment_mode || "upi"
  );
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (order) {
      setQtyBilled(String(order.qty_needed || 1));
      setPaymentMode(order.payment_mode || "upi");
      setError("");
    }
  }, [order]);

  if (!order) return null;

  const qtyNum = Math.max(1, Number.parseInt(qtyBilled, 10) || 1);
  const unitPrice = Number(order.unit_price || order.part?.unit_price || 0);
  const totalAmount = Math.round(qtyNum * unitPrice * 100) / 100;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!sellerOrg?.id) {
      setError("Seller organization profile missing.");
      return;
    }

    if (typeof availableQty === "number" && qtyNum > availableQty) {
      setError(
        `Insufficient stock: only ${availableQty} units left in inventory.`
      );
      return;
    }

    try {
      setSubmitting(true);
      const bill = await approveHoldOrderAndGenerateBill({
        orderId: order.id,
        sellerOrgId: sellerOrg.id,
        buyerOrgId: order.buyer_org_id,
        partId: order.part_id,
        qtyBilled: qtyNum,
        totalAmount,
        paymentMode,
        urgentRequestId: order.urgent_request_id,
      });
      if (onBillGenerated) onBillGenerated(bill, order);
      onClose();
    } catch (err) {
      setError(err.message || "Failed to generate bill and deduct stock.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="modal" role="dialog" aria-modal="true">
      <form onSubmit={handleSubmit} className="edit-form">
        <h4 style={{ margin: "0 0 0.25rem", color: "#b22222" }}>
          Approve & Generate Bill / Challan
        </h4>
        <p style={{ margin: "0.2rem 0" }}>
          <strong>Part:</strong> {order.part_name || order.part?.part_name} (
          {order.part_number || order.part?.part_number})
        </p>
        <p style={{ margin: "0.2rem 0" }}>
          <strong>Buyer:</strong> {order.buyer?.name || order.buyer_org_id}
        </p>
        <p style={{ margin: "0.2rem 0" }}>
          <strong>Urgency:</strong>{" "}
          {order.urgency === "line_down" ? "Line Down (Urgent)" : "Standard"}
        </p>
        <p style={{ margin: "0.2rem 0" }}>
          <strong>Current Internal Stock:</strong>{" "}
          {typeof availableQty === "number" ? availableQty : "—"}
        </p>

        <label style={{ fontWeight: 600, fontSize: "0.9rem" }}>
          Quantity Billed
          <input
            type="number"
            min="1"
            max={typeof availableQty === "number" ? availableQty : undefined}
            value={qtyBilled}
            onChange={(e) => setQtyBilled(e.target.value)}
            required
            className="form-input"
            style={{ marginTop: "0.25rem" }}
          />
        </label>

        <label style={{ fontWeight: 600, fontSize: "0.9rem" }}>
          Payment Mode
          <select
            value={paymentMode}
            onChange={(e) => setPaymentMode(e.target.value)}
            className="form-input"
            style={{ marginTop: "0.25rem" }}
          >
            {PAYMENT_MODES.map((m) => (
              <option key={m.value} value={m.value}>
                {m.label}
              </option>
            ))}
          </select>
        </label>

        <p style={{ margin: "0.25rem 0", fontWeight: 700 }}>
          Total Bill Amount: ₹{totalAmount} (₹{unitPrice} × {qtyNum})
        </p>

        {error && <p className="error-text">{error}</p>}

        <div style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem" }}>
          <button type="submit" disabled={submitting} className="submit-btn">
            {submitting
              ? "Generating Bill..."
              : "Generate Bill & Deduct Stock"}
          </button>
          <button
            type="button"
            className="delete-btn"
            style={{ width: "100%" }}
            onClick={onClose}
          >
            Cancel
          </button>
        </div>
      </form>
    </div>
  );
}
