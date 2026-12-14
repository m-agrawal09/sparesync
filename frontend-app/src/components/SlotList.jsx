import React from "react";
import "../styles/SlotList.css";
import { useLanguage } from "./LanguageContext";
import texts from "../translations/SlotList";
const API_BASE_URL = process.env.REACT_APP_BACKEND_URL;
export default function SlotList({ slots, onSelect }) {
  const { language } = useLanguage();

 
  const t = texts[language];

  return (
    <ul className="slot-list">
      {slots.map((slot) => (
        <li
          key={slot._id}
          className="slot-item"
          onClick={() => onSelect(slot)}
          title={t.clickForDetails}
        >
          <div className="slot-content">
            {/* Slot Thumbnail */}
            <div className="slot-thumbnail">
              {slot.images.map((fileId) => (
                <img
                  key={fileId}
                  src={`${API_BASE_URL}/api/upload/${fileId}`}
                  alt="Parking Slot"
                  className="slot-image"
                  onError={(e) => (e.target.style.display = 'none')} // Hide broken images gracefully
                />
              ))}
            </div>

            {/* Slot Info */}
            <div className="slot-info">
              <h4 className="slot-address">{slot.address}</h4>
              <p>
                {t.availableSlots} {slot.availableSlots}
              </p>
              <p>
                {t.price} ₹{slot.price}
              </p>
            </div>
          </div>
        </li>
      ))}
    </ul>
  );
}