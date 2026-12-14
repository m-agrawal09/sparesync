import React from "react";
import "../styles/BookingForm.css";
import { useLanguage } from "./LanguageContext";
import texts from "../translations/BookingForm";

export default function BookingForm({
  bookingDetails,
  setBookingDetails,
  onSubmit,
  bookingMessage,
  maxSlots,
}) {
  const { language } = useLanguage();
  const t = texts[language] || texts.en;

  const handleNoOfSlotsChange = (e) => {
    const newCount = Number(e.target.value);
    setBookingDetails((prev) => {
      const slots = prev.slots ? [...prev.slots] : [];
      if (slots.length < newCount) {
        for (let i = slots.length; i < newCount; i++) {
          slots.push({ vehicleNumber: "" });
        }
      } else if (slots.length > newCount) {
        slots.length = newCount;
      }
      return { ...prev, noOfSlots: newCount, slots };
    });
  };

  const handleSlotChange = (index, e) => {
    const { name, value } = e.target;
    setBookingDetails((prev) => {
      const slots = [...(prev.slots || [])];
      slots[index] = { ...slots[index], [name]: value };
      return { ...prev, slots };
    });
  };

  const handleChange = (e) => {
    const { name, value, type } = e.target;
    if (name !== "noOfSlots") {
      setBookingDetails((prev) => ({
        ...prev,
        [name]: type === "number" ? Number(value) : value,
      }));
    }
  };

  if (maxSlots === 0) {
    return (
      <p className="no-slots-message">
        {t.noSlotsAvailable || "No spare parts available currently"}
      </p>
    );
  }

  return (
    <form onSubmit={onSubmit} className="booking-form">
      <label className="booking-label">
        {t.numberOfSlots}
        <input
          type="number"
          name="noOfSlots"
          min={1}
          max={maxSlots}
          value={bookingDetails.noOfSlots}
          onChange={handleNoOfSlotsChange}
          required
          className="booking-input"
        />
      </label>

      <label className="booking-label">
        Urgency Level:
        <select
          name="urgency"
          value={bookingDetails.urgency || "standard"}
          onChange={handleChange}
          className="booking-input"
        >
          <option value="standard">Standard (Planned Maintenance)</option>
          <option value="line_down">Line Down (Urgent Machine Stop)</option>
        </select>
      </label>

      <label className="booking-label">
        {t.fromTime}
        <input
          type="datetime-local"
          name="fromTime"
          value={bookingDetails.fromTime}
          onChange={handleChange}
          required
          className="booking-input"
        />
      </label>

      <label className="booking-label">
        {t.toTime}
        <input
          type="datetime-local"
          name="toTime"
          value={bookingDetails.toTime}
          onChange={handleChange}
          required
          className="booking-input"
        />
      </label>

      {bookingDetails.slots?.map((slot, idx) => (
        <label key={idx} className="booking-label">
          {`${t.vehicleNumber} ${idx + 1}`}
          <input
            type="text"
            name="vehicleNumber"
            value={slot.vehicleNumber}
            onChange={(e) => handleSlotChange(idx, e)}
            required
            className="booking-input"
            placeholder={t.vehicleNumberPlaceholder || ""}
          />
        </label>
      ))}

      <button type="submit" className="booking-btn">
        {t.confirmBooking}
      </button>

      {bookingMessage && (
        <p
          className={`booking-message ${
            bookingMessage.startsWith(
              language === "en" ? "Part request" : "अनुरोध सफल"
            )
              ? "success"
              : "error"
          }`}
        >
          {bookingMessage}
        </p>
      )}
    </form>
  );
}
