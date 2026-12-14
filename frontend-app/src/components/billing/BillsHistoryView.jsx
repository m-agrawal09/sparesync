import React from "react";

const MODE_LABELS = {
  upi: "UPI",
  challan: "Challan / Pay on Pickup",
  gateway: "Online Gateway",
};

export default function BillsHistoryView({ bills = [] }) {
  return (
    <div className="bottom-section">
      <h3 className="section-title" style={{ marginTop: 0 }}>
        Generated Digital Bills & Challans
      </h3>
      {bills.length === 0 ? (
        <p style={{ textAlign: "center" }}>
          No bills or challans generated yet.
        </p>
      ) : (
        <table className="info-table">
          <thead>
            <tr>
              <th>Part</th>
              <th>Buyer</th>
              <th>Qty Billed</th>
              <th>Total Amount</th>
              <th>Payment Mode</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {bills.map((bill) => (
              <tr key={bill.id}>
                <td>
                  {bill.part?.part_name || bill.part_id}
                  {bill.part?.part_number ? ` (${bill.part.part_number})` : ""}
                </td>
                <td>{bill.buyer?.name || bill.buyer_org_id}</td>
                <td>{bill.qty_billed}</td>
                <td>₹{bill.total_amount}</td>
                <td>{MODE_LABELS[bill.payment_mode] || bill.payment_mode}</td>
                <td>{bill.status}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
