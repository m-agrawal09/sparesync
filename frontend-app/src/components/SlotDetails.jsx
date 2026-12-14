import React, { useState } from "react";
import BookingForm from "./BookingForm";
import BookingInvoice from "./BookingInvoice";
import { MapContainer, TileLayer, Marker, Popup } from "react-leaflet";
import L from "leaflet";
import "../styles/SlotDetails.css";
import { useLanguage } from "./LanguageContext";
import texts from "../translations/SlotDetails";
import { generateBillAndDeductStock } from "../services/billingService";
import { listOrganizations } from "../services/orgService";

const API_BASE_URL = process.env.REACT_APP_BACKEND_URL;

// Custom maroon marker
const customMarker = new L.Icon({
  iconUrl:
    "https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-red.png",
  shadowUrl:
    "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png",
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41],
});

export default function SlotDetails({
  slot,
  buyerOrg,
  onBack,
  bookingDetails,
  setBookingDetails,
  bookingMessage,
}) {
  const { language } = useLanguage();
  const t = texts[language] || texts.en;

  const [step, setStep] = useState(1);
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [bookingId, setBookingId] = useState(null);

  const partTitle = slot.part_name || slot.address;
  const unitPrice = Number(slot.unit_price ?? slot.price ?? 0);
  const isAvailable =
    typeof slot.is_available === "boolean"
      ? slot.is_available
      : Boolean(slot.active ?? true);
  const supplierName = slot.org_name || slot.host?.name || "Verified Supplier";
  const supplierPhone = slot.org_phone || slot.host?.phone || "—";

  const lat =
    slot.lat !== undefined && slot.lat !== null
      ? Number(slot.lat)
      : slot.location?.coordinates?.[1];
  const lng =
    slot.lng !== undefined && slot.lng !== null
      ? Number(slot.lng)
      : slot.location?.coordinates?.[0];

  const handlePaymentSubmit = async () => {
    if (!bookingDetails.paymentRFID) {
      alert(t.enterRFIDAlert);
      return;
    }
    if (!bookingId) {
      alert("Request ID missing. Please complete part request first.");
      return;
    }
    setShowSuccessModal(true);
  };

  const resetBooking = () => {
    setShowSuccessModal(false);
    setStep(1);
    setBookingDetails({
      fromTime: "",
      toTime: "",
      noOfSlots: 1,
      acceptedTerms: false,
      paymentRFID: "",
    });
    onBack();
  };

  const handleRequestSubmit = async (e) => {
    e.preventDefault();
    if (
      !isAvailable ||
      bookingDetails.noOfSlots < 1 ||
      !bookingDetails.fromTime ||
      !bookingDetails.toTime
    ) {
      alert(t.invalidBookingDetails);
      return;
    }

    try {
      let resolvedBuyerOrgId = buyerOrg?.id;
      if (!resolvedBuyerOrgId || resolvedBuyerOrgId === slot.org_id) {
        const orgs = await listOrganizations();
        const altBuyer = orgs.find((o) => o.id !== slot.org_id);
        resolvedBuyerOrgId = altBuyer?.id;
      }

      if (!resolvedBuyerOrgId) {
        alert("No distinct buyer organization available to complete request.");
        return;
      }

      const qty = Number.parseInt(bookingDetails.noOfSlots, 10) || 1;
      const bill = await generateBillAndDeductStock({
        sellerOrgId: slot.org_id,
        buyerOrgId: resolvedBuyerOrgId,
        partId: slot.id,
        qtyBilled: qty,
        totalAmount: unitPrice * qty,
        paymentMode: "challan",
      });

      setBookingId(bill.id);
      setStep(2);
    } catch (error) {
      alert(error.message || "Part request failed");
    }
  };

  return (
    <div className="slotdetails-wrapper">
      <button className="back-button" onClick={onBack}>
        {t.backButton}
      </button>

      <div className="slot-details">
        <div className="slot-info">
          <h2>{t.slotDetails}</h2>
          <table className="details-table">
            <tbody>
              <tr>
                <td>{t.address}</td>
                <td>{partTitle}</td>
              </tr>
              {slot.part_number && (
                <tr>
                  <td>Part Number</td>
                  <td>{slot.part_number}</td>
                </tr>
              )}
              {slot.category && (
                <tr>
                  <td>Category</td>
                  <td>{slot.category}</td>
                </tr>
              )}
              <tr>
                <td>Availability</td>
                <td>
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
                </td>
              </tr>
              <tr>
                <td>{t.pricePerSlot}</td>
                <td>₹{unitPrice}</td>
              </tr>
              <tr>
                <td>{t.host}</td>
                <td>
                  {supplierName}
                  {slot.industrial_zone ? ` (${slot.industrial_zone})` : ""}
                  {slot.is_verified ? " ✓ Verified" : ""}
                </td>
              </tr>
              <tr>
                <td>{t.phone}</td>
                <td>{supplierPhone}</td>
              </tr>
            </tbody>
          </table>

          {slot.images?.length > 0 && (
            <div className="slot-images">
              {slot.images.map((img, i) => (
                <img
                  key={i}
                  src={`${API_BASE_URL}/api/upload/${img}`}
                  alt={`Spare part ${i + 1}`}
                />
              ))}
            </div>
          )}
        </div>

        <div className="slot-map">
          {lat && lng ? (
            <MapContainer center={[lat, lng]} zoom={16} className="map-container">
              <TileLayer
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                attribution="© OpenStreetMap contributors"
              />
              <Marker position={[lat, lng]} icon={customMarker}>
                <Popup>
                  {partTitle} — {supplierName}
                </Popup>
              </Marker>
            </MapContainer>
          ) : (
            <p>{t.noLocationData}</p>
          )}
        </div>
      </div>

      {/* Booking steps in separate section */}
      <div className="booking-section">
        {step === 1 && (
          <BookingForm
            bookingDetails={bookingDetails}
            setBookingDetails={setBookingDetails}
            onSubmit={handleRequestSubmit}
            bookingMessage={bookingMessage}
            maxSlots={isAvailable ? undefined : 0}
          />
        )}

        {step === 2 && (
          <BookingInvoice
            bookingDetails={bookingDetails}
            setBookingDetails={setBookingDetails}
            slotPrice={unitPrice}
            onConfirm={() => {
              if (bookingDetails.acceptedTerms) {
                setStep(3);
              } else {
                alert(t.acceptTermsAlert);
              }
            }}
            errorMessage={bookingMessage}
          />
        )}

        {step === 3 && (
          <div className="payment-section">
            <h3>{t.paymentTitle}</h3>
            <p>{t.paymentInstruction}</p>
            {slot.qrCode && (
              <div className="slot-qrcode">
                <img
                  src={`${API_BASE_URL}/api/upload/${slot.qrCode}`}
                  alt="QR Code"
                  className="qr-preview"
                />
              </div>
            )}
            <label>
              {t.enterPaymentRFID}
              <input
                type="text"
                name="paymentRFID"
                value={bookingDetails.paymentRFID || ""}
                onChange={(e) =>
                  setBookingDetails({
                    ...bookingDetails,
                    paymentRFID: e.target.value,
                  })
                }
                placeholder={t.paymentPlaceholder}
                className="rfid-input"
              />
            </label>
            <button className="payment-btn" onClick={handlePaymentSubmit}>
              {t.paymentBtn}
            </button>
          </div>
        )}
      </div>

      {showSuccessModal && (
        <div className="modal-overlay">
          <div className="modal-content">
            <h3>{t.bookingSuccessTitle}</h3>
            <p>{t.bookingSuccessMessage}</p>
            <button onClick={resetBooking} className="success-btn">
              {t.bookingSuccessBtn}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
