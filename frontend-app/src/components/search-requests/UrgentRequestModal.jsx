import React, { useState, useEffect } from "react";
import { createUrgentRequest } from "../../services/requestsService";
import "../../styles/Modal.css";
import "../../styles/BookingForm.css";
import "../../styles/MyBookings.css";

const CATEGORIES = [
  "Bearings",
  "Proximity Sensors",
  "V-Belts",
  "Solenoid Valves",
  "PLC Modules",
  "Motors & Drives",
  "Hydraulics & Seals",
  "Fasteners & Other",
];

export default function UrgentRequestModal({
  isOpen,
  onClose,
  requesterOrg,
  initialQuery = "",
  initialCategory = "Bearings",
  onCreated,
}) {
  const [partQuery, setPartQuery] = useState(initialQuery);
  const [category, setCategory] = useState(initialCategory || "Bearings");
  const [qtyNeeded, setQtyNeeded] = useState("1");
  const [isLineDown, setIsLineDown] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (isOpen) {
      setPartQuery(initialQuery || "");
      setCategory(
        initialCategory && initialCategory !== "All"
          ? initialCategory
          : "Bearings"
      );
      setQtyNeeded("1");
      setIsLineDown(true);
      setError("");
    }
  }, [isOpen, initialQuery, initialCategory]);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!requesterOrg?.id) {
      setError("Organization profile missing. Cannot broadcast urgent request.");
      return;
    }

    if (!partQuery.trim()) {
      setError("Please describe the required spare part or model number.");
      return;
    }

    try {
      setSubmitting(true);
      const created = await createUrgentRequest({
        requester_org_id: requesterOrg.id,
        part_query: partQuery.trim(),
        category,
        qty_needed: Math.max(1, Number.parseInt(qtyNeeded, 10) || 1),
        is_line_down: isLineDown,
      });
      if (onCreated) onCreated(created);
      onClose();
    } catch (err) {
      setError(err.message || "Failed to broadcast urgent request.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="modal-overlay"
      role="dialog"
      aria-modal="true"
      aria-label="Line Down Urgent Request"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal-content">
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            marginBottom: "0.5rem",
          }}
        >
          <h3 style={{ margin: 0, color: "#991b1b" }}>
            Line Down - Urgent Request
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            style={{
              background: "#f1f5f9",
              border: "0.0625rem solid #cbd5e1",
              borderRadius: "0.375rem",
              width: "2rem",
              height: "2rem",
              fontSize: "1.1rem",
              cursor: "pointer",
              color: "#0f172a",
            }}
          >
            &times;
          </button>
        </div>
        {requesterOrg?.name && (
          <p style={{ fontSize: "0.9rem", marginBottom: "0.75rem" }}>
            Broadcasting from <strong>{requesterOrg.name}</strong> (
            {requesterOrg.industrial_zone})
          </p>
        )}

        <form onSubmit={handleSubmit} className="booking-form">
          <button
            type="button"
            onClick={() => setIsLineDown((prev) => !prev)}
            className="booking-btn"
            style={{
              backgroundColor: isLineDown ? "#dc3545" : "#6c757d",
              marginBottom: "0.25rem",
            }}
          >
            {isLineDown
              ? "LINE DOWN ACTIVE - Critical Production Stop"
              : "Standard Urgent Request (Click to mark Line Down)"}
          </button>

          <label className="booking-label" htmlFor="urgent-part-query">
            Part Name / Model Number / Description
            <input
              id="urgent-part-query"
              name="partQuery"
              type="text"
              value={partQuery}
              onChange={(e) => setPartQuery(e.target.value)}
              placeholder="e.g., SMC SY5120 5/2 Solenoid Valve or 6205 bearing"
              required
              className="booking-input"
            />
          </label>

          <label className="booking-label" htmlFor="urgent-category">
            Category
            <select
              id="urgent-category"
              name="urgentCategory"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="booking-input"
            >
              {CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </label>

          <label className="booking-label" htmlFor="urgent-qty-needed">
            Quantity Needed
            <input
              id="urgent-qty-needed"
              name="qtyNeeded"
              type="number"
              min="1"
              value={qtyNeeded}
              onChange={(e) => setQtyNeeded(e.target.value)}
              required
              className="booking-input"
            />
          </label>

          {error && <p className="booking-message error">{error}</p>}

          <div className="modal-actions">
            <button
              type="submit"
              disabled={submitting}
              className="booking-btn"
              style={{ flex: "1 1 8rem" }}
            >
              {submitting ? "Broadcasting..." : "Broadcast Urgent Alert"}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="cancel-modal-btn"
            >
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
