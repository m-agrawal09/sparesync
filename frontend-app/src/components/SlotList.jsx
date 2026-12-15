import React, { useMemo } from "react";
import "../styles/SlotList.css";
import { useLanguage } from "./LanguageContext";
import texts from "../translations/SlotList";
import {
  buildUniquePartImageMap,
  resolvePartImage,
} from "../utils/partImageResolver";

const ROLE_LABELS = {
  factory: "Factory",
  dealer: "Dealer",
  repair_shop: "Repair Shop",
};

function formatINR(amount) {
  const num = Number(amount ?? 0);
  return Number.isFinite(num) ? num.toLocaleString("en-IN") : "0";
}

export default function SlotList({ slots, onSelect, viewMode = "grid" }) {
  const { language } = useLanguage();
  const t = texts[language] || texts.en;
  const uniqueImages = useMemo(
    () => buildUniquePartImageMap(slots || []),
    [slots]
  );

  if (viewMode === "list") {
    return (
      <div className="parts-table-wrap">
        <table className="parts-spec-table">
          <thead>
            <tr>
              <th>Part & SKU</th>
              <th>Category</th>
              <th>Vendor & Location</th>
              <th>Status</th>
              <th>Unit Price</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {slots.map((slot) => {
              const partId = slot.id || slot._id;
              const partTitle = slot.part_name || slot.address;
              const roleLabel =
                ROLE_LABELS[slot.org_role] || slot.org_role || "Supplier";
              const unitPrice = slot.unit_price ?? slot.price ?? 0;
              const isAvailable =
                typeof slot.is_available === "boolean"
                  ? slot.is_available
                  : Boolean(slot.active ?? true);

              return (
                <tr key={partId} onClick={() => onSelect(slot)}>
                  <td>
                    <span className="table-part-name">{partTitle}</span>
                    {slot.part_number && (
                      <span className="table-part-sku">
                        Part #: {slot.part_number}
                      </span>
                    )}
                  </td>
                  <td>{slot.category || "Spare Part"}</td>
                  <td>
                    <div>
                      <strong>{slot.org_name || "Verified Supplier"}</strong>{" "}
                      <span>
                        ({slot.is_verified ? `Verified ${roleLabel}` : roleLabel})
                      </span>
                    </div>
                    <div className="table-part-sku">
                      {slot.industrial_zone || "Industrial Zone"}
                      {typeof slot.distance_km === "number"
                        ? ` • ${slot.distance_km} km`
                        : ""}
                    </div>
                  </td>
                  <td>
                    <span
                      className={`table-status-badge ${
                        isAvailable ? "available" : "out-of-stock"
                      }`}
                    >
                      {isAvailable ? "Available" : "Out of Stock"}
                    </span>
                  </td>
                  <td>
                    <strong>₹{formatINR(unitPrice)}</strong>
                  </td>
                  <td>
                    <button
                      type="button"
                      className="part-request-btn"
                      onClick={(e) => {
                        e.stopPropagation();
                        onSelect(slot);
                      }}
                    >
                      Request Part
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    );
  }

  return (
    <ul className="slot-list">
      {slots.map((slot, index) => {
        const partId = slot.id || slot._id;
        const mapKey = partId || `idx-${index}`;
        const partTitle = slot.part_name || slot.address;
        const partNumber = slot.part_number;
        const category = slot.category || "Spare Part";
        const roleLabel =
          ROLE_LABELS[slot.org_role] || slot.org_role || "Supplier";
        const unitPrice = slot.unit_price ?? slot.price ?? 0;
        const isAvailable =
          typeof slot.is_available === "boolean"
            ? slot.is_available
            : Boolean(slot.active ?? true);
        const thumbUrl = uniqueImages.get(mapKey) || resolvePartImage(slot);

        return (
          <li
            key={partId}
            className="slot-item"
            onClick={() => onSelect(slot)}
            title={t.clickForDetails}
          >
            <div className="slot-content">
              {/* Tier 1: Single crisp thumbnail + max 1 status pill */}
              <div className="slot-thumbnail">
                {thumbUrl ? (
                  <img
                    src={thumbUrl}
                    alt={partTitle || "Spare Part"}
                    className="slot-image"
                    onError={(e) => {
                      e.target.style.display = "none";
                    }}
                  />
                ) : (
                  <span className="slot-placeholder">{category}</span>
                )}
                <span
                  className={`part-status-pill ${
                    isAvailable ? "available" : "out-of-stock"
                  }`}
                >
                  {isAvailable ? "Available" : "Out of Stock"}
                </span>
              </div>

              <div className="slot-info">
                {/* Tier 2: Identity */}
                <div className="part-identity-block">
                  <h4 className="slot-address">{partTitle}</h4>
                  <div className="part-sku-line">
                    {partNumber && (
                      <span className="part-sku-code">Part #: {partNumber}</span>
                    )}
                    {partNumber && <span>•</span>}
                    <span className="part-category-text">{category}</span>
                  </div>
                </div>

                {/* Tier 3: Vendor & Fulfilment Meta */}
                <div className="part-vendor-meta">
                  <p className="part-vendor-name">
                    {slot.org_name || "Local Industrial Supplier"}
                  </p>
                  <p className="part-fulfilment-line">
                    <span>{slot.industrial_zone || "MIDC / SEZ"}</span>
                    {typeof slot.distance_km === "number" && (
                      <span>• {slot.distance_km} km</span>
                    )}
                    <span>•</span>
                    <span
                      className={`part-cert-tag ${
                        slot.is_verified ? "verified" : ""
                      }`}
                    >
                      {slot.is_verified
                        ? `✓ Verified ${roleLabel}`
                        : roleLabel}
                    </span>
                  </p>
                </div>

                {/* Tier 4: Footer Action Row */}
                <div className="part-card-footer">
                  <div className="part-price-stack">
                    <span className="part-price-value">
                      ₹{formatINR(unitPrice)}
                    </span>
                    <span className="part-stock-sub">
                      {isAvailable ? "Ready to dispatch" : "Out of stock"}
                    </span>
                  </div>
                  <button
                    type="button"
                    className="part-request-btn"
                    onClick={(e) => {
                      e.stopPropagation();
                      onSelect(slot);
                    }}
                  >
                    Request Part
                  </button>
                </div>
              </div>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
