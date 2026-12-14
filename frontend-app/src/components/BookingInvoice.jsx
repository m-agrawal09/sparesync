import React from "react";
import "../styles/BookingInvoice.css";
import { useLanguage } from "./LanguageContext";
import texts from "../translations/BookingInvoice";

const PAYMENT_MODES = [
  { value: "upi", label: "UPI (Immediate Settlement)" },
  { value: "challan", label: "Challan / Pay on Pickup" },
  { value: "gateway", label: "Online Gateway" },
];

export default function BookingInvoice({
  bookingDetails,
  setBookingDetails,
  slotPrice,
  onConfirm,
  errorMessage,
}) {
  const { language } = useLanguage();
  const t = texts[language] || texts.en;

  const qty = Math.max(1, Number.parseInt(bookingDetails.noOfSlots, 10) || 1);
  const from = bookingDetails.fromTime ? new Date(bookingDetails.fromTime) : null;
  const to = bookingDetails.toTime ? new Date(bookingDetails.toTime) : null;
  const durationMs = from && to ? Math.max(0, to - from) : 0;
  const durationHours = Math.ceil((durationMs / (1000 * 60 * 60)) * 100) / 100;
  const durationDays = Math.floor(durationHours / 24);
  const durationRemainingHours = Math.round((durationHours % 24) * 100) / 100;

  const totalAmount = Math.round(qty * Number(slotPrice || 0) * 100) / 100;
  const urgencyLabel =
    bookingDetails.urgency === "line_down"
      ? "Line Down (Urgent)"
      : "Standard";

  const handleCheckboxChange = (e) => {
    setBookingDetails((prev) => ({
      ...prev,
      acceptedTerms: e.target.checked,
    }));
  };

  const handlePaymentModeChange = (e) => {
    setBookingDetails((prev) => ({
      ...prev,
      paymentMode: e.target.value,
    }));
  };

  return (
    <div className="invoice-container">
      <h3 className="invoice-title">{t.invoiceTitle}</h3>
      <p className="invoice-line">
        {t.numberOfSlots} <b>{qty}</b>
      </p>
      <p className="invoice-line">
        Urgency: <b>{urgencyLabel}</b>
      </p>
      <p className="invoice-line">
        {t.pricePerSlot} <b>₹{slotPrice}</b>
      </p>

      {durationHours > 0 && (
        <p className="invoice-line">
          {t.durationHours}{" "}
          <b>
            {durationDays > 0 &&
              `${durationDays} day${durationDays > 1 ? "s" : ""} `}
            {durationRemainingHours > 0 &&
              `${durationRemainingHours} hr${
                durationRemainingHours > 1 ? "s" : ""
              }`}
          </b>
        </p>
      )}

      <p className="invoice-line">
        {t.totalAmount} <b>₹{totalAmount}</b>
      </p>

      <label className="invoice-line">
        Payment Mode:
        <select
          name="paymentMode"
          value={bookingDetails.paymentMode || "upi"}
          onChange={handlePaymentModeChange}
          className="booking-input"
          style={{ marginTop: "0.35rem" }}
        >
          {PAYMENT_MODES.map((mode) => (
            <option key={mode.value} value={mode.value}>
              {mode.label}
            </option>
          ))}
        </select>
      </label>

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
        className={`invoice-btn ${
          bookingDetails.acceptedTerms ? "active" : "disabled"
        }`}
      >
        {t.confirmAndPay}
      </button>

      {errorMessage && <p className="invoice-error">{errorMessage}</p>}
    </div>
  );
}
