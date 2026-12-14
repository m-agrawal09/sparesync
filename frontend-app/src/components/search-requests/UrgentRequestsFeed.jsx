import React, { useEffect, useState, useCallback } from "react";
import {
  listUrgentRequests,
  subscribeToUrgentRequests,
  updateUrgentRequestStatus,
} from "../../services/requestsService";
import { calculateDistanceKm } from "../../services/mockStore";

const ROLE_LABELS = {
  factory: "Factory",
  dealer: "Dealer",
  repair_shop: "Repair Shop",
};

export default function UrgentRequestsFeed({ activeOrg, buyerCoords }) {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showAllZones, setShowAllZones] = useState(false);
  const [actionStatus, setActionStatus] = useState("");

  const loadRequests = useCallback(async () => {
    try {
      const data = await listUrgentRequests();
      setRequests(data || []);
      setError("");
    } catch (err) {
      console.error("Failed to load urgent requests:", err);
      setError(err.message || "Failed to load urgent requests.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadRequests();
    const unsubscribe = subscribeToUrgentRequests(() => {
      loadRequests();
    });
    return () => {
      if (typeof unsubscribe === "function") unsubscribe();
    };
  }, [loadRequests]);

  const refLat = buyerCoords?.lat ?? activeOrg?.lat;
  const refLng = buyerCoords?.lng ?? activeOrg?.lng;
  const activeZone = activeOrg?.industrial_zone;

  const openRequests = requests
    .filter((req) => req.status === "open")
    .filter((req) => {
      if (showAllZones || !activeZone || !req.requester?.industrial_zone) {
        return true;
      }
      return req.requester.industrial_zone === activeZone;
    })
    .map((req) => {
      const reqLat = req.requester?.lat;
      const reqLng = req.requester?.lng;
      const distanceKm =
        typeof refLat === "number" &&
        typeof refLng === "number" &&
        typeof reqLat === "number" &&
        typeof reqLng === "number"
          ? calculateDistanceKm(refLat, refLng, Number(reqLat), Number(reqLng))
          : null;
      return { ...req, distanceKm };
    })
    .sort((a, b) => {
      if (a.is_line_down !== b.is_line_down) return a.is_line_down ? -1 : 1;
      if (a.distanceKm !== null && b.distanceKm !== null) {
        return a.distanceKm - b.distanceKm;
      }
      return new Date(b.created_at) - new Date(a.created_at);
    });

  const handleRespond = async (req, nextStatus) => {
    try {
      await updateUrgentRequestStatus(req.id, nextStatus);
      setActionStatus(
        `Request for "${req.part_query}" marked as ${nextStatus}.`
      );
      loadRequests();
    } catch (err) {
      setActionStatus(err.message || "Could not update request status.");
    }
  };

  return (
    <div style={{ width: "min(100%, 64rem)", margin: "1rem auto 0" }}>
      <h3 className="section-title">
        Live Urgent Requests Feed
        {activeZone && !showAllZones ? ` (${activeZone})` : " (All Zones)"}
      </h3>

      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          justifyContent: "space-between",
          alignItems: "center",
          gap: "0.5rem",
          marginBottom: "0.75rem",
        }}
      >
        <span style={{ fontSize: "0.9rem", fontWeight: 600 }}>
          {openRequests.length} open request
          {openRequests.length === 1 ? "" : "s"} nearby
        </span>
        {activeZone && (
          <button
            type="button"
            onClick={() => setShowAllZones((prev) => !prev)}
            className="nav-btn"
            style={{ padding: "0.4rem 0.85rem", fontSize: "0.85rem" }}
          >
            {showAllZones
              ? `Filter: ${activeZone} Only`
              : "Show All Industrial Zones"}
          </button>
        )}
      </div>

      {actionStatus && <p className="success-text">{actionStatus}</p>}
      {error && <p className="error-text">{error}</p>}

      {loading ? (
        <p>Loading live urgent requests...</p>
      ) : openRequests.length === 0 ? (
        <p
          style={{
            background: "rgba(255, 255, 255, 0.9)",
            padding: "0.85rem",
            borderRadius: "0.5rem",
            textAlign: "center",
          }}
        >
          No open urgent requests in{" "}
          {showAllZones || !activeZone ? "any zone" : activeZone} right now.
        </p>
      ) : (
        <ul className="slot-list">
          {openRequests.map((req) => {
            const requesterName = req.requester?.name || "Nearby Factory";
            const requesterRole =
              ROLE_LABELS[req.requester?.role] || "Factory";
            const zone = req.requester?.industrial_zone || "Industrial Zone";

            return (
              <li key={req.id} className="slot-item" style={{ cursor: "default" }}>
                <div
                  style={{
                    display: "flex",
                    flexWrap: "wrap",
                    justifyContent: "space-between",
                    alignItems: "center",
                    gap: "0.5rem",
                    marginBottom: "0.4rem",
                  }}
                >
                  <span
                    style={{
                      display: "inline-block",
                      padding: "0.2rem 0.6rem",
                      borderRadius: "999rem",
                      fontSize: "0.75rem",
                      fontWeight: 700,
                      backgroundColor: req.is_line_down ? "#dc3545" : "#fff3cd",
                      color: req.is_line_down ? "#ffffff" : "#856404",
                    }}
                  >
                    {req.is_line_down
                      ? "LINE DOWN — URGENT"
                      : "URGENT REQUEST"}
                  </span>
                  <span style={{ fontSize: "0.8125rem", color: "#555" }}>
                    {zone}
                    {typeof req.distanceKm === "number"
                      ? ` • ${req.distanceKm} km`
                      : ""}
                  </span>
                </div>

                <h4 className="slot-address" style={{ marginBottom: "0.35rem" }}>
                  {req.part_query}
                </h4>
                <p style={{ margin: "0.2rem 0" }}>
                  <strong>Category:</strong> {req.category} •{" "}
                  <strong>Qty Needed:</strong> {req.qty_needed}
                </p>
                <p style={{ margin: "0.2rem 0" }}>
                  <strong>From:</strong> {requesterName} ({requesterRole})
                  {req.requester?.phone ? ` • ${req.requester.phone}` : ""}
                </p>

                <div
                  style={{
                    display: "flex",
                    flexWrap: "wrap",
                    gap: "0.5rem",
                    marginTop: "0.65rem",
                  }}
                >
                  <button
                    type="button"
                    className="edit-btn"
                    onClick={() => handleRespond(req, "matched")}
                  >
                    Respond / I Have Stock
                  </button>
                  <button
                    type="button"
                    className="delete-btn"
                    style={{ backgroundColor: "#28a745" }}
                    onClick={() => handleRespond(req, "fulfilled")}
                  >
                    Mark Fulfilled
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
