import React from "react";
import "../styles/BookingInvoice.css";
import { useLanguage } from "./LanguageContext";
import texts from "../translations/BookingInvoice";

export default function BookingInvoice({ bookingDetails, setBookingDetails, slotPrice, onConfirm, errorMessage }) {
  const { language } = useLanguage();

  const from = new Date(bookingDetails.fromTime);
  const to = new Date(bookingDetails.toTime);
  const durationMs = to - from;
  const durationHoursFloat = durationMs / (1000 * 60 * 60);

  // Duration in total hours, rounded to 2 decimal places
  const durationHours = Math.ceil(durationHoursFloat * 100) / 100;

  const durationDays = Math.floor(durationHours / 24);
  const durationRemainingHours = Math.round((durationHours % 24) * 100) / 100;

  // Total amount based on ceiling of days
  const totalDays = Math.ceil(durationHours / 24);
  const totalAmount = bookingDetails.noOfSlots * slotPrice * totalDays;

  
  const handleCheckboxChange = (e) => {
    setBookingDetails((prev) => ({
      ...prev,
      acceptedTerms: e.target.checked,
    }));
  };


  const t = texts[language];

  return (
    <div className="invoice-container">
      <h3 className="invoice-title">{t.invoiceTitle}</h3>
      <p className="invoice-line">
        {t.numberOfSlots} <b>{bookingDetails.noOfSlots}</b>
      </p>
      <p className="invoice-line">
        {t.pricePerSlot} <b>₹{slotPrice}</b>
      </p>

      <p className="invoice-line">
        {t.durationHours}{" "}
        <b>
          {durationDays > 0 && `${durationDays} day${durationDays > 1 ? "s" : ""} `}
          {durationRemainingHours > 0 && `${durationRemainingHours} hr${durationRemainingHours > 1 ? "s" : ""}`}
        </b>
      </p>

      <p className="invoice-line">
        {t.totalAmount} <b>₹{totalAmount}</b>
      </p>
      

      <label className="invoice-checkbox">
        <input
          type="checkbox"
          checked={bookingDetails.acceptedTerms || false}
          onChange={handleCheckboxChange}
        />{" "}
        {t.acceptTermsText}{" "}
        <a href="/terms" target="_blank" rel="noopener noreferrer">
          {t.termsLinkText}
        </a>
      </label>

      <button
        onClick={onConfirm}
        disabled={!bookingDetails.acceptedTerms}
        className={`invoice-btn ${bookingDetails.acceptedTerms ? "active" : "disabled"}`}
      >
        {t.confirmAndPay}
      </button>

      {errorMessage && <p className="invoice-error">{errorMessage}</p>}
    </div>
  );
}
