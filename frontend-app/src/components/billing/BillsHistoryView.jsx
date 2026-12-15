import React from "react";

const MODE_LABELS = {
  upi: "UPI",
  challan: "Challan / Pay on Pickup",
  gateway: "Online Gateway",
};

function formatINR(amount) {
  const num = Number(amount ?? 0);
  return Number.isFinite(num) ? num.toLocaleString("en-IN") : "0";
}

export default function BillsHistoryView({ bills = [], pendingCount = 0 }) {
  return (
    <section className="bottom-section">
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          justifyContent: "space-between",
          alignItems: "center",
          gap: "0.5rem",
        }}
      >
        <h3 className="section-title">Generated Digital Bills & Challans</h3>
        <span className="section-count-badge">{bills.length} issued</span>
      </div>

      {bills.length === 0 ? (
        <div className="bills-empty-state">
          <strong>No bills or challans issued yet.</strong>{" "}
          {pendingCount > 0
            ? `Approve any of the ${pendingCount} pending hold order${
                pendingCount === 1 ? "" : "s"
              } above to generate a digital GST bill or pickup challan and automatically deduct inventory.`
            : "Once a buyer submits a Request / Hold Part order, approve it above to generate a digital bill or challan."}
        </div>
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
                  <strong>{bill.part?.part_name || bill.part_id}</strong>
                  {bill.part?.part_number ? ` (${bill.part.part_number})` : ""}
                </td>
                <td>{bill.buyer?.name || bill.buyer_org_id}</td>
                <td>{bill.qty_billed}</td>
                <td>
                  <strong>₹{formatINR(bill.total_amount)}</strong>
                </td>
                <td>{MODE_LABELS[bill.payment_mode] || bill.payment_mode}</td>
                <td>{bill.status}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}
