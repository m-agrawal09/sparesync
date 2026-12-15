import React from "react";
import "../styles/SlotList.css";
import { useLanguage } from "./LanguageContext";
import texts from "../translations/SlotList";

const API_BASE_URL = process.env.REACT_APP_BACKEND_URL;

const ROLE_LABELS = {
  factory: "Factory",
  dealer: "Dealer",
  repair_shop: "Repair Shop",
};

const CATEGORY_FALLBACK_IMAGES = {
  Bearings: "/part-images/bearings.jpg",
  "Proximity Sensors": "/part-images/proximity-sensors.jpg",
  "V-Belts": "/part-images/v-belts.jpg",
  "Solenoid Valves": "/part-images/solenoid-valves.jpg",
  "PLC Modules": "/part-images/plc-modules.jpg",
};

export default function SlotList({ slots, onSelect }) {
  const { language } = useLanguage();
  const t = texts[language] || texts.en;

  return (
    <ul className="slot-list">
      {slots.map((slot) => {
        const partId = slot.id || slot._id;
        const partTitle = slot.part_name || slot.address;
        const partNumber = slot.part_number;
        const category = slot.category;
        const roleKey = slot.org_role || "";
        const roleLabel = ROLE_LABELS[roleKey] || roleKey || "Supplier";
        const unitPrice = slot.unit_price ?? slot.price ?? 0;
        const isAvailable =
          typeof slot.is_available === "boolean"
            ? slot.is_available
            : Boolean(slot.active ?? true);
        const images = Array.isArray(slot.images) ? slot.images : [];
        const fallbackImg = slot.image_url || CATEGORY_FALLBACK_IMAGES[category];

        return (
          <li
            key={partId}
            className="slot-item"
            onClick={() => onSelect(slot)}
            title={t.clickForDetails}
          >
            <div className="slot-content">
              {/* Top Media Banner with Category & Availability Pill Overlay */}
              <div className="slot-thumbnail">
                {images.length > 0 ? (
                  images.map((fileId) => (
                    <img
                      key={fileId}
                      src={`${API_BASE_URL}/api/upload/${fileId}`}
                      alt={partTitle || "Spare Part"}
                      className="slot-image"
                      onError={(e) => {
                        e.target.style.display = "none";
                      }}
                    />
                  ))
                ) : fallbackImg ? (
                  <img
                    src={fallbackImg}
                    alt={partTitle || "Spare Part"}
                    className="slot-image"
                    onError={(e) => {
                      e.target.style.display = "none";
                    }}
                  />
                ) : (
                  <span className="slot-placeholder">
                    {category || "Industrial Spare Part"}
                  </span>
                )}

                <div className="part-media-overlay">
                  <span className="part-category-chip">
                    {category || "Spare Part"}
                  </span>
                  <span
                    className={`part-status-pill ${
                      isAvailable ? "available" : "out-of-stock"
                    }`}
                  >
                    {isAvailable ? "Available" : "Out of Stock"}
                  </span>
                </div>
              </div>

              {/* Public Part Card Body (never exposes raw stock quantity) */}
              <div className="slot-info">
                <h4 className="slot-address">{partTitle}</h4>

                {partNumber && (
                  <span className="part-sku-badge">Part # {partNumber}</span>
                )}

                <div className="part-supplier-box">
                  {slot.org_name && (
                    <div className="part-supplier-row">
                      <span>{slot.org_name}</span>
                      <span className={`part-role-badge ${roleKey}`}>
                        {roleLabel}
                      </span>
                    </div>
                  )}

                  {(slot.industrial_zone ||
                    typeof slot.distance_km === "number") && (
                    <p className="part-zone-distance">
                      {slot.industrial_zone && (
                        <span>{slot.industrial_zone}</span>
                      )}
                      {typeof slot.distance_km === "number" && (
                        <span className="part-distance-tag">
                          {slot.distance_km} km away
                        </span>
                      )}
                    </p>
                  )}
                </div>

                <div className="part-card-footer">
                  <div className="part-price-group">
                    <span className="part-price-value">₹{unitPrice}</span>
                    <span className="part-price-unit">/ unit</span>
                  </div>
                  <span className="part-cta-pill">Request / Hold →</span>
                </div>
              </div>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
