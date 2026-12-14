import React from "react";
import "../styles/SlotList.css";
import { useLanguage } from "./LanguageContext";
import texts from "../translations/SlotList";

const API_BASE_URL = process.env.REACT_APP_BACKEND_URL;

export default function SlotList({ slots, onSelect }) {
  const { language } = useLanguage();
  const t = texts[language] || texts.en;

  return (
    <ul className="slot-list">
      {slots.map((slot) => {
        const partId = slot.id || slot._id;
        const partTitle = slot.part_name || slot.address;
        const partNumber = slot.part_number;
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
                ) : (
                  <span className="slot-placeholder">
                    {slot.category || "Spare Part"}
                  </span>
                )}
              </div>

              {/* Public Part Info (never exposes raw stock quantity) */}
              <div className="slot-info">
                <h4 className="slot-address">{partTitle}</h4>
                {partNumber && (
                  <p>
                    <strong>Part #:</strong> {partNumber}
                  </p>
                )}
                {slot.org_name && (
                  <p>
                    {slot.org_name}
                    {slot.industrial_zone ? ` (${slot.industrial_zone})` : ""}
                    {typeof slot.distance_km === "number"
                      ? ` • ${slot.distance_km} km`
                      : ""}
                  </p>
                )}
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
                    {isAvailable ? "In Stock / Available" : "Out of Stock"}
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
