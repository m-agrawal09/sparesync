import React, { useState } from "react";
import BookingForm from "./BookingForm";
import BookingInvoice from "./BookingInvoice";
import { MapContainer, TileLayer, Marker, Popup } from "react-leaflet";
import L from "leaflet";
import "../styles/SlotDetails.css";
import { useLanguage } from "./LanguageContext";
import texts from "../translations/SlotDetails";
import {
  createPendingHoldOrder,
  updateHoldOrderCheckout,
} from "../services/billingService";
import { listOrganizations } from "../services/orgService";
import { createUrgentRequest } from "../services/requestsService";

const API_BASE_URL = process.env.REACT_APP_BACKEND_URL;

const ROLE_LABELS = {
  factory: "Factory",
  dealer: "Dealer",
  repair_shop: "Repair Shop",
};

const PAYMENT_MODES = [
  { value: "upi", label: "UPI (Immediate Settlement)" },
  { value: "challan", label: "Challan / Pay on Pickup" },
  { value: "gateway", label: "Online Gateway" },
];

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
  const [pendingOrderId, setPendingOrderId] = useState(null);
  const [urgentAlertStatus, setUrgentAlertStatus] = useState("");

  const isLineDown = bookingDetails.urgency === "line_down";
  const paymentMode = bookingDetails.paymentMode || "upi";

  const partTitle = slot.part_name || slot.address;
  const unitPrice = Number(slot.unit_price ?? slot.price ?? 0);
  const isAvailable =
    typeof slot.is_available === "boolean"
      ? slot.is_available
      : Boolean(slot.active ?? true);
  const supplierName = slot.org_name || slot.host?.name || "Verified Supplier";
  const supplierRole = ROLE_LABELS[slot.org_role] || slot.org_role || "Supplier";
  const supplierPhone = slot.org_phone || slot.host?.phone || "-";

  const lat =
    slot.lat !== undefined && slot.lat !== null
      ? Number(slot.lat)
      : slot.location?.coordinates?.[1];
  const lng =
    slot.lng !== undefined && slot.lng !== null
      ? Number(slot.lng)
      : slot.location?.coordinates?.[0];

  const resolveBuyerOrgId = async () => {
    let resolvedId = buyerOrg?.id;
    if (!resolvedId || resolvedId === slot.org_id) {
      const orgs = await listOrganizations();
      const altBuyer = orgs.find((o) => o.id !== slot.org_id);
      resolvedId = altBuyer?.id;
    }
    return resolvedId;
  };

  const toggleLineDownUrgency = () => {
    setBookingDetails((prev) => ({
      ...prev,
      urgency: prev.urgency === "line_down" ? "standard" : "line_down",
    }));
  };

  const handleBroadcastLineDown = async () => {
    setUrgentAlertStatus("");
    try {
      const requesterOrgId = buyerOrg?.id || (await resolveBuyerOrgId());
      if (!requesterOrgId) {
        setUrgentAlertStatus("Organization profile missing for broadcast.");
        return;
      }
      const qty = Number.parseInt(bookingDetails.noOfSlots, 10) || 1;
      await createUrgentRequest({
        requester_org_id: requesterOrgId,
        part_query: `${partTitle}${slot.part_number ? ` (${slot.part_number})` : ""}`,
        category: slot.category || "Bearings",
        qty_needed: qty,
        is_line_down: true,
      });
      setBookingDetails((prev) => ({ ...prev, urgency: "line_down" }));
      setUrgentAlertStatus(
        "Line Down Urgent Request broadcast to nearby factories & dealers."
      );
    } catch (err) {
      setUrgentAlertStatus(
        err.message || "Failed to broadcast Line Down request."
      );
    }
  };

  const handlePaymentSubmit = async () => {
    if (paymentMode !== "challan" && !bookingDetails.paymentRFID?.trim()) {
      alert(t.enterRFIDAlert);
      return;
    }
    if (!pendingOrderId) {
      alert("Request ID missing. Please complete part request first.");
      return;
    }
    try {
      await updateHoldOrderCheckout(pendingOrderId, {
        paymentMode,
        paymentRef: bookingDetails.paymentRFID || "CHALLAN-PICKUP",
      });
      setShowSuccessModal(true);
    } catch (err) {
      alert(err.message || "Failed to save payment preference.");
    }
  };

  const resetBooking = () => {
    setShowSuccessModal(false);
    setStep(1);
    setPendingOrderId(null);
    setUrgentAlertStatus("");
    setBookingDetails({
      fromTime: "",
      toTime: "",
      noOfSlots: 1,
      urgency: "standard",
      paymentMode: "upi",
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
      const resolvedBuyerOrgId = await resolveBuyerOrgId();
      if (!resolvedBuyerOrgId) {
        alert("No distinct buyer organization available to complete request.");
        return;
      }

      const qty = Number.parseInt(bookingDetails.noOfSlots, 10) || 1;
      const machineIds = (bookingDetails.slots || [])
        .map((s) => s.vehicleNumber)
        .filter(Boolean)
        .join(", ");

      const order = await createPendingHoldOrder({
        sellerOrgId: slot.org_id,
        buyerOrgId: resolvedBuyerOrgId,
        buyerUserId: localStorage.getItem("userId") || "demo-buyer",
        partId: slot.id,
        partName: partTitle,
        partNumber: slot.part_number,
        category: slot.category,
        unitPrice,
        qtyNeeded: qty,
        urgency: bookingDetails.urgency || "standard",
        fromTime: bookingDetails.fromTime,
        toTime: bookingDetails.toTime,
        machineId: machineIds,
        paymentMode: bookingDetails.paymentMode || "upi",
      });

      setPendingOrderId(order.id);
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
                    {isAvailable ? "Available" : "Out of Stock"}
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
                  {supplierName} ({supplierRole})
                  {slot.industrial_zone ? ` • ${slot.industrial_zone}` : ""}
                  {slot.is_verified ? " ✓ Verified" : ""}
                </td>
              </tr>
              {typeof slot.distance_km === "number" && (
                <tr>
                  <td>Distance</td>
                  <td>{slot.distance_km} km away</td>
                </tr>
              )}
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
                  {partTitle} - {supplierName} ({supplierRole})
                </Popup>
              </Marker>
            </MapContainer>
          ) : (
            <p>{t.noLocationData}</p>
          )}
        </div>
      </div>

      {/* Booking / Hold Request + Invoice + Checkout Steps */}
      <div className="booking-section">
        {step === 1 && (
          <>
            <div
              style={{
                width: "min(100%, 26rem)",
                display: "flex",
                flexDirection: "column",
                gap: "0.5rem",
              }}
            >
              <button
                type="button"
                onClick={toggleLineDownUrgency}
                className="booking-btn"
                style={{
                  backgroundColor: isLineDown ? "#dc3545" : "#856404",
                }}
              >
                {isLineDown
                  ? "LINE DOWN ACTIVE (Click for Standard)"
                  : "Line Down - Urgent Request"}
              </button>
              <button
                type="button"
                onClick={handleBroadcastLineDown}
                className="booking-btn"
                style={{ backgroundColor: "#dc3545" }}
              >
                Broadcast Immediate Line Down Alert to Zone
              </button>
              {urgentAlertStatus && (
                <p className="booking-message success">{urgentAlertStatus}</p>
              )}
            </div>

            <BookingForm
              bookingDetails={bookingDetails}
              setBookingDetails={setBookingDetails}
              onSubmit={handleRequestSubmit}
              bookingMessage={bookingMessage}
              maxSlots={isAvailable ? undefined : 0}
            />
          </>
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
            <p>
              Select your preferred settlement method. The supplier will approve
              and issue the final digital bill / challan.
            </p>

            <label
              style={{
                display: "flex",
                flexDirection: "column",
                gap: "0.35rem",
                width: "min(100%, 24rem)",
                fontWeight: 600,
              }}
            >
              Payment Mode:
              <select
                name="paymentMode"
                value={paymentMode}
                onChange={(e) =>
                  setBookingDetails((prev) => ({
                    ...prev,
                    paymentMode: e.target.value,
                  }))
                }
                className="rfid-input"
                style={{ width: "100%" }}
              >
                {PAYMENT_MODES.map((mode) => (
                  <option key={mode.value} value={mode.value}>
                    {mode.label}
                  </option>
                ))}
              </select>
            </label>

            {paymentMode === "upi" && <p>{t.paymentInstruction}</p>}
            {paymentMode === "challan" && (
              <p>
                Challan / Pay on Pickup selected - settle upon gate pass pickup
                after supplier approval.
              </p>
            )}
            {paymentMode === "gateway" && (
              <p>
                Online Gateway selected - enter your gateway transaction
                reference below.
              </p>
            )}

            {slot.qrCode && paymentMode === "upi" && (
              <div className="slot-qrcode">
                <img
                  src={`${API_BASE_URL}/api/upload/${slot.qrCode}`}
                  alt="QR Code"
                  className="qr-preview"
                />
              </div>
            )}

            <label
              style={{
                display: "flex",
                flexDirection: "column",
                gap: "0.35rem",
                width: "min(100%, 24rem)",
              }}
            >
              {paymentMode === "challan"
                ? "Pickup Note / Gate Ref (optional):"
                : t.enterPaymentRFID}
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
                placeholder={
                  paymentMode === "challan"
                    ? "Optional driver / gate reference"
                    : t.paymentPlaceholder
                }
                className="rfid-input"
                style={{ width: "100%" }}
              />
            </label>

            <button className="payment-btn" onClick={handlePaymentSubmit}>
              {paymentMode === "challan"
                ? "Confirm Hold (Pay on Pickup Challan)"
                : t.paymentBtn}
            </button>
          </div>
        )}
      </div>

      {showSuccessModal && (
        <div className="modal-overlay">
          <div className="modal-content">
            <h3>{t.bookingSuccessTitle}</h3>
            <p>
              Hold request recorded ({PAYMENT_MODES.find((m) => m.value === paymentMode)?.label}).
              Supplier will approve & generate the bill/challan from their dashboard.
            </p>
            <button onClick={resetBooking} className="success-btn">
              {t.bookingSuccessBtn}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
