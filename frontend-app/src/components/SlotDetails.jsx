import React, { useState } from "react";
import BookingForm from "./BookingForm";
import BookingInvoice from "./BookingInvoice";
import axios from "axios";
import { MapContainer, TileLayer, Marker, Popup } from "react-leaflet";
import L from "leaflet";
import "../styles/SlotDetails.css";
import { useLanguage } from "./LanguageContext";
import texts from "../translations/SlotDetails";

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
  onBack,
  bookingDetails,
  setBookingDetails,
  bookingMessage,
}) {
  const { language } = useLanguage();


  const t = texts[language];
  const [step, setStep] = useState(1);
  const [showSuccessModal, setShowSuccessModal] = useState(false);

  const handlePaymentSubmit = async () => {
    if (!bookingDetails.paymentRFID) {
      alert(t.enterRFIDAlert);
      return;
    }
    if (!bookingId) {
      alert("Request ID missing. Please complete part request first.");
      return;
    }
    try {
      const token = localStorage.getItem("token");
      
      await axios.post(
        `${API_BASE_URL}/api/payment/verify`,
        {
          bookingId,
          paymentRFID: bookingDetails.paymentRFID,
        },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setShowSuccessModal(true);
    } catch (err) {
      alert(err.response?.data.error || `${t.paymentBtn} ${t.paymentBtn} असफल रहा।`);
    }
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
  const [bookingId, setBookingId] = useState(null);


  const [lng, lat] = slot.location?.coordinates || [null, null];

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
                <td>{slot.address}</td>
              </tr>
              <tr>
                <td>{t.totalSlots}</td>
                <td>{slot.totalSlots}</td>
              </tr>
              <tr>
                <td>{t.availableSlots}</td>
                <td>{slot.availableSlots}</td>
              </tr>
              <tr>
                <td>{t.pricePerSlot}</td>
                <td>₹{slot.price}</td>
              </tr>
              <tr>
                <td>{t.host}</td>
                <td>
                  {slot.host?.name} ({slot.host?.email})
                </td>
              </tr>
              <tr>
                <td>{t.phone}</td>
                <td>{slot.host?.phone}</td>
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
                <Popup>{slot.address}</Popup>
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

            onSubmit={async (e) => {
              e.preventDefault();
              if (
                bookingDetails.noOfSlots < 1 ||
                bookingDetails.noOfSlots > slot.availableSlots ||
                !bookingDetails.fromTime ||
                !bookingDetails.toTime
              ) {
                alert(t.invalidBookingDetails);
                return;
              }
              try {
                const token = localStorage.getItem("token");
                const totalAmount =
                  slot.price *
                  bookingDetails.noOfSlots *
                  Math.ceil(
                    (new Date(bookingDetails.toTime) - new Date(bookingDetails.fromTime)) /
                      (24 * 60 * 60 * 1000)
                  );

                const res = await axios.post(
                  `${API_BASE_URL}/api/booking`,
                  {
                    parkingSlotId: slot._id,
                    fromTime: bookingDetails.fromTime,
                    toTime: bookingDetails.toTime,
                    noOfSlots: bookingDetails.noOfSlots,
                    totalAmount,
                  },
                  { headers: { Authorization: `Bearer ${token}` } }
                );
                setBookingId(res.data.booking._id);  // Store booking id here
                setStep(2);
              } catch (error) {
                alert(error.response?.data.error || "Part request failed");
              }
            }}
            
            bookingMessage={bookingMessage}
            maxSlots={slot.availableSlots}
          />
        )}

        {step === 2 && (
          <BookingInvoice
            bookingDetails={bookingDetails}
            setBookingDetails={setBookingDetails}
            slotPrice={slot.price}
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
            <h2>{t.bookingSuccessTitle}</h2>
            <p>{t.bookingSuccessMessage}</p>
            <button className="success-btn" onClick={resetBooking}>
              {t.bookingSuccessBtn}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
