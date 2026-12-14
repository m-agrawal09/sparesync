import React, { useState, useEffect } from "react";
import axios from "axios";
import SlotList from "./SlotList";
import SlotDetails from "./SlotDetails";
import Modal from "./Modal";
import MyBookings from "./MyBookings";
import "../styles/UserDashboard.css";
import { useLanguage } from "./LanguageContext";
import texts from "../translations/UserDashboard";

// NEW: Import ChatWidget component
import ChatWidget from "./ChatWidget";

const API_BASE_URL = process.env.REACT_APP_BACKEND_URL;
const backendURL = `${API_BASE_URL}/api/slots`;

export default function UserDashboard({ userName }) {
  const { language } = useLanguage();
  
  const t = texts[language];

  const [slots, setSlots] = useState([]);
  const [selectedSlot, setSelectedSlot] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [view, setView] = useState("slots");
  const [showBookingForm, setShowBookingForm] = useState(false);
  const [bookingDetails, setBookingDetails] = useState({
    fromTime: "",
    toTime: "",
    noOfSlots: 1,
  });
  const [bookingMessage, setBookingMessage] = useState("");
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [modalMessage, setModalMessage] = useState("");

  useEffect(() => {
    async function fetchSlots() {
      setLoading(true);
      try {
        const token = localStorage.getItem("token");
        const res = await axios.get(backendURL, {
          headers: { Authorization: `Bearer ${token}` },
        });
        setSlots(res.data.filter((slot) => slot.active && slot.availableSlots > 0));
        setLoading(false);
      } catch (err) {
        setError(t.loadError);
        setLoading(false);
      }
    }
    fetchSlots();
  }, [t.loadError]);

  const handleBookingSubmit = async (e) => {
    e.preventDefault();
    setBookingMessage("");

    if (
      !bookingDetails.noOfSlots ||
      bookingDetails.noOfSlots < 1 ||
      bookingDetails.noOfSlots > selectedSlot.availableSlots
    ) {
      setBookingMessage(t.enterValidSlots(selectedSlot.availableSlots));
      return;
    }
    if (!bookingDetails.fromTime || !bookingDetails.toTime) {
      setBookingMessage(t.enterFromToTimes);
      return;
    }

    try {
      const token = localStorage.getItem("token");
      const bookingData = {
        parkingSlotId: selectedSlot._id,
        fromTime: bookingDetails.fromTime,
        toTime: bookingDetails.toTime,
        noOfSlots: bookingDetails.noOfSlots,
        totalAmount: selectedSlot.price * bookingDetails.noOfSlots,
      };
      const res = await axios.post(
        `${API_BASE_URL}/api/booking`,
        bookingData,
        { headers: { Authorization: `Bearer ${token}` } }
      );

      setBookingMessage(t.bookingSuccessPrefix + res.data.booking._id);
      setShowBookingForm(false);
      setModalMessage(t.bookingConfirmationEmail);
      setShowSuccessModal(true);

      // Refresh slot availability
      const updatedSlots = (
        await axios.get(backendURL, {
          headers: { Authorization: `Bearer ${token}` },
        })
      ).data;
      setSlots(
        updatedSlots.filter((slot) => slot.active && slot.availableSlots > 0)
      );
      const updatedSlot = updatedSlots.find(
        (slot) => slot._id === selectedSlot._id
      );
      setSelectedSlot(updatedSlot || null);
    } catch (err) {
      setBookingMessage(err.response?.data.error || t.bookingFailed);
    }
  };

  const handleBack = () => {
    setSelectedSlot(null);
    setShowBookingForm(false);
    setBookingMessage("");
    setBookingDetails({ fromTime: "", toTime: "", noOfSlots: 1 });
  };

  if (loading) return <p>{t.loadingSlots}</p>;
  if (error)
    return (
      <p style={t.bookingErrorColor}>
        {error}
      </p>
    );

  if (!selectedSlot) {
    return (
      <>
        <div className="dashboard-container">
          {showSuccessModal && (
            <Modal
              message={modalMessage}
              onClose={() => setShowSuccessModal(false)}
            />
          )}

          <h2 className="dashboard-title">{t.userDashboard}</h2>
          <p className="dashboard-welcome">
            {t.welcome}, {userName}!
          </p>

          <div className="dashboard-nav">
            <button
              onClick={() => setView("slots")}
              disabled={view === "slots"}
              className={`nav-btn ${view === "slots" ? "active" : ""}`}
            >
              {t.availableSlots}
            </button>
            <button
              onClick={() => setView("bookings")}
              disabled={view === "bookings"}
              className={`nav-btn ${view === "bookings" ? "active" : ""}`}
            >
              {t.myBookings}
            </button>
          </div>

          {view === "slots" && (
            <>
              <h3 className="section-title">{t.availableSlots}</h3>
              {slots.length === 0 ? (
                <p>{t.noAvailableSlots}</p>
              ) : (
                <SlotList slots={slots} onSelect={setSelectedSlot} />
              )}
            </>
          )}

          {view === "bookings" && (
            <>
              <MyBookings />
              <button onClick={() => setView("slots")} className="back-btn">
                {t.backToSlots}
              </button>
            </>
          )}
        </div>

        {/* Chat widget added at bottom right */}
        <ChatWidget />
      </>
    );
  }

  return (
    <>
      <SlotDetails
        slot={selectedSlot}
        onBack={handleBack}
        showBookingForm={showBookingForm}
        setShowBookingForm={setShowBookingForm}
        bookingDetails={bookingDetails}
        setBookingDetails={setBookingDetails}
        handleBookingSubmit={handleBookingSubmit}
        bookingMessage={bookingMessage}
      />
      {/* Chat widget added at bottom right */}
      <ChatWidget />
    </>
  );
}