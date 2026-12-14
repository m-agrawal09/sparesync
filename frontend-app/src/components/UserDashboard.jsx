import React, { useState, useEffect, useCallback } from "react";
import SlotList from "./SlotList";
import SlotDetails from "./SlotDetails";
import MyBookings from "./MyBookings";
import "../styles/UserDashboard.css";
import { useLanguage } from "./LanguageContext";
import texts from "../translations/UserDashboard";
import ChatWidget from "./ChatWidget";
import { isSupabaseConfigured, supabase } from "../lib/supabaseClient";
import {
  getActiveDemoOrganization,
  getOrganizationByOwner,
} from "../services/orgService";
import { listPublicAvailableParts } from "../services/partsService";

export default function UserDashboard({ userName }) {
  const { language } = useLanguage();
  const t = texts[language] || texts.en;

  const [slots, setSlots] = useState([]);
  const [buyerOrg, setBuyerOrg] = useState(null);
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

  const fetchPublicParts = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      let org = null;
      if (isSupabaseConfigured && supabase) {
        const {
          data: { user },
        } = await supabase.auth.getUser();
        if (user?.id) {
          org = await getOrganizationByOwner(user.id);
        }
      } else {
        org = getActiveDemoOrganization();
      }
      setBuyerOrg(org);

      const publicRows = await listPublicAvailableParts({
        buyerLat: org?.lat,
        buyerLng: org?.lng,
      });

      setSlots(publicRows.filter((part) => Boolean(part.is_available)));
      setLoading(false);
    } catch (err) {
      console.error("Failed to load public_available_parts:", err);
      setError(t.loadError);
      setLoading(false);
    }
  }, [t.loadError]);

  useEffect(() => {
    fetchPublicParts();
  }, [fetchPublicParts]);

  const handleBack = () => {
    setSelectedSlot(null);
    setShowBookingForm(false);
    setBookingMessage("");
    setBookingDetails({ fromTime: "", toTime: "", noOfSlots: 1 });
    fetchPublicParts();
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
        buyerOrg={buyerOrg}
        onBack={handleBack}
        showBookingForm={showBookingForm}
        setShowBookingForm={setShowBookingForm}
        bookingDetails={bookingDetails}
        setBookingDetails={setBookingDetails}
        bookingMessage={bookingMessage}
      />
      {/* Chat widget added at bottom right */}
      <ChatWidget />
    </>
  );
}
