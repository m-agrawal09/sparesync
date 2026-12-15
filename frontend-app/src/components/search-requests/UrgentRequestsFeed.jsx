import React, { useEffect, useState, useCallback } from "react";
import {
  listUrgentRequests,
  subscribeToUrgentRequests,
  updateUrgentRequestStatus,
} from "../../services/requestsService";
import { calculateDistanceKm } from "../../services/mockStore";
import "../../styles/UrgentRequestsFeed.css";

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
    <section className="urgent-feed-section">
      <h3 className="section-title">
        Live Urgent Requests Feed
        {activeZone && !showAllZones ? ` (${activeZone})` : " (All Zones)"}
      </h3>

      <div className="urgent-feed-toolbar">
        <span className="urgent-feed-count">
          <span className="urgent-feed-dot" aria-hidden="true" />
          {openRequests.length} open request
          {openRequests.length === 1 ? "" : "s"} nearby
        </span>
        {activeZone && (
          <button
            type="button"
            onClick={() => setShowAllZones((prev) => !prev)}
            className="urgent-filter-btn"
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
        <p className="urgent-empty-card">Loading live urgent requests...</p>
      ) : openRequests.length === 0 ? (
        <p className="urgent-empty-card">
          No open urgent requests in{" "}
          {showAllZones || !activeZone ? "any zone" : activeZone} right now.
        </p>
      ) : (
        <ul className="urgent-feed-grid">
          {openRequests.map((req) => {
            const requesterName = req.requester?.name || "Nearby Factory";
            const requesterRole =
              ROLE_LABELS[req.requester?.role] || "Factory";
            const zone = req.requester?.industrial_zone || "Industrial Zone";

            return (
              <li
                key={req.id}
                className={`urgent-card ${
                  req.is_line_down ? "line-down" : "standard"
                }`}
              >
                <div className="urgent-card-header">
                  <span
                    className={`urgent-priority-pill ${
                      req.is_line_down ? "line-down" : "standard"
                    }`}
                  >
                    {req.is_line_down
                      ? "Line Down — Urgent"
                      : "Urgent Request"}
                  </span>
                  <span className="urgent-zone-meta">
                    <span>{zone}</span>
                    {typeof req.distanceKm === "number" && (
                      <span className="urgent-distance-chip">
                        {req.distanceKm} km
                      </span>
                    )}
                  </span>
                </div>

                <h4 className="urgent-part-title">{req.part_query}</h4>

                <div className="urgent-specs-row">
                  <div className="urgent-spec-item">
                    <span className="urgent-spec-label">Category</span>
                    <span className="urgent-spec-value">{req.category}</span>
                  </div>
                  <div className="urgent-spec-item">
                    <span className="urgent-spec-label">Qty Needed</span>
                    <span className="urgent-spec-value">
                      {req.qty_needed} unit{req.qty_needed === 1 ? "" : "s"}
                    </span>
                  </div>
                </div>

                <div className="urgent-requester-box">
                  <span className="urgent-requester-name">
                    <span>{requesterName}</span>
                    <span className="urgent-role-chip">{requesterRole}</span>
                  </span>
                  {req.requester?.phone && (
                    <span className="urgent-phone-text">
                      Contact: {req.requester.phone}
                    </span>
                  )}
                </div>

                <div className="urgent-card-actions">
                  <button
                    type="button"
                    className="urgent-respond-btn"
                    onClick={() => handleRespond(req, "matched")}
                  >
                    Respond / I Have Stock
                  </button>
                  <button
                    type="button"
                    className="urgent-fulfill-btn"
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
    </section>
  );
}
