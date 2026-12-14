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
  Bearings: "https://upload.wikimedia.org/wikipedia/commons/thumb/3/3a/Ball_bearing_01.jpg/640px-Ball_bearing_01.jpg",
  "Proximity Sensors": "https://upload.wikimedia.org/wikipedia/commons/thumb/5/5e/Inductive_proximity_sensor.jpg/640px-Inductive_proximity_sensor.jpg",
  "V-Belts": "https://upload.wikimedia.org/wikipedia/commons/thumb/2/2f/V-belt.jpg/640px-V-belt.jpg",
  "Solenoid Valves": "https://upload.wikimedia.org/wikipedia/commons/thumb/9/9a/Solenoid_valve.jpg/640px-Solenoid_valve.jpg",
  "PLC Modules": "https://upload.wikimedia.org/wikipedia/commons/thumb/4/4e/Siemens_S7-1200_PLC.jpg/640px-Siemens_S7-1200_PLC.jpg",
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
        const roleLabel =
          ROLE_LABELS[slot.org_role] || slot.org_role || "Supplier";
        const unitPrice = slot.unit_price ?? slot.price ?? 0;
        const isAvailable =
          typeof slot.is_available === "boolean"
            ? slot.is_available
            : Boolean(slot.active ?? true);
        const images = Array.isArray(slot.images) ? slot.images : [];

        return (
          <li
            key={partId}
            className="slot-item"
            onClick={() => onSelect(slot)}
            title={t.clickForDetails}
          >
            <div className="slot-content">
              {/* Part Thumbnail */}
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
                ) : (slot.image_url || CATEGORY_FALLBACK_IMAGES[category]) ? (
                  <img
                    src={slot.image_url || CATEGORY_FALLBACK_IMAGES[category]}
                    alt={partTitle || "Spare Part"}
                    className="slot-image"
                    onError={(e) => {
                      e.target.style.display = "none";
                    }}
                  />
                ) : (
                  <span className="slot-placeholder">
                    {category || "Spare Part"}
                  </span>
                )}
              </div>

              {/* Public Part Card Info (hides exact stock quantities) */}
              <div className="slot-info">
                <h4 className="slot-address">{partTitle}</h4>
                {partNumber && (
                  <p>
                    <strong>Part #:</strong> {partNumber}
                  </p>
                )}
                {category && (
                  <p>
                    <strong>Category:</strong> {category}
                  </p>
                )}
                {slot.org_name && (
                  <p>
                    {slot.org_name}{" "}
                    <span
                      style={{
                        display: "inline-block",
                        padding: "0.1rem 0.45rem",
                        borderRadius: "0.25rem",
                        fontSize: "0.75rem",
                        fontWeight: 600,
                        backgroundColor: "#eef2f7",
                        color: "#333333",
                      }}
                    >
                      {roleLabel}
                    </span>
                  </p>
                )}
                <p>
                  {slot.industrial_zone ? `${slot.industrial_zone}` : ""}
                  {typeof slot.distance_km === "number"
                    ? `${slot.industrial_zone ? " • " : ""}${slot.distance_km} km`
                    : ""}
                </p>
                <p>
                  <span
                    style={{
                      display: "inline-block",
                      padding: "0.15rem 0.55rem",
                      borderRadius: "999rem",
                      fontSize: "0.8rem",
                      fontWeight: 600,
                      backgroundColor: isAvailable ? "#d4edda" : "#f8d7da",
                      color: isAvailable ? "#155724" : "#721c24",
                    }}
                  >
                    {isAvailable ? "Available" : "Out of Stock"}
                  </span>
                </p>
                <p>
                  {t.price} ₹{unitPrice}
                </p>
              </div>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
