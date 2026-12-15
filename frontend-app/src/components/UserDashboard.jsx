import React, { useState, useEffect, useCallback } from "react";
import SlotList from "./SlotList";
import SlotDetails from "./SlotDetails";
import MyBookings from "./MyBookings";
import LocationPicker from "./LocationPicker";
import UrgentRequestModal from "./search-requests/UrgentRequestModal";
import UrgentRequestsFeed from "./search-requests/UrgentRequestsFeed";
import "../styles/UserDashboard.css";
import { useLanguage } from "./LanguageContext";
import texts from "../translations/UserDashboard";
import ChatWidget from "./ChatWidget";
import { isSupabaseConfigured, supabase } from "../lib/supabaseClient";
import {
  getActiveDemoOrganization,
  getOrganizationByOwner,
} from "../services/orgService";
import { searchPublicParts } from "../services/partsService";

const PART_CATEGORIES = [
  "All",
  "Bearings",
  "Proximity Sensors",
  "V-Belts",
  "Solenoid Valves",
  "PLC Modules",
  "Motors & Drives",
  "Hydraulics & Seals",
  "Fasteners & Other",
];

export default function UserDashboard({ userName }) {
  const { language } = useLanguage();
  const t = texts[language] || texts.en;

  const [slots, setSlots] = useState([]);
  const [buyerOrg, setBuyerOrg] = useState(null);
  const [buyerCoords, setBuyerCoords] = useState(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [showLocationPicker, setShowLocationPicker] = useState(false);
  const [showUrgentModal, setShowUrgentModal] = useState(false);

  const [selectedSlot, setSelectedSlot] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [view, setView] = useState("slots");
  const [showBookingForm, setShowBookingForm] = useState(false);
  const [bookingDetails, setBookingDetails] = useState({
    fromTime: "",
    toTime: "",
    noOfSlots: 1,
    urgency: "standard",
    paymentMode: "upi",
  });
  const [bookingMessage, setBookingMessage] = useState("");
  const [alertNotice, setAlertNotice] = useState("");

  useEffect(() => {
    if (!selectedSlot) return;
    window.history.pushState({ slotOpen: true }, "");
    const onPopState = () => {
      setSelectedSlot(null);
      setShowBookingForm(false);
    };
    window.addEventListener("popstate", onPopState);
    return () => {
      window.removeEventListener("popstate", onPopState);
    };
  }, [selectedSlot]);

  useEffect(() => {
    let active = true;

    async function loadBuyerOrg() {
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
        if (!active) return;
        setBuyerOrg(org);
        if (org && typeof org.lat === "number" && typeof org.lng === "number") {
          setBuyerCoords({ lat: org.lat, lng: org.lng });
        }
      } catch (err) {
        console.error("Failed to resolve buyer organization:", err);
      }
    }

    loadBuyerOrg();
    return () => {
      active = false;
    };
  }, []);

  const fetchPublicParts = useCallback(async () => {
    setError(null);
    try {
      const results = await searchPublicParts({
        query: searchQuery,
        category: selectedCategory,
        onlyAvailable: true,
        buyerLat: buyerCoords?.lat,
        buyerLng: buyerCoords?.lng,
      });
      setSlots(results);
      setLoading(false);
    } catch (err) {
      console.error("Failed to search public_available_parts:", err);
      setError(t.loadError);
      setLoading(false);
    }
  }, [searchQuery, selectedCategory, buyerCoords, t.loadError]);

  useEffect(() => {
    fetchPublicParts();
  }, [fetchPublicParts]);

  const handleUseGps = () => {
    if (!navigator.geolocation) {
      setAlertNotice("Browser geolocation is unavailable.");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setBuyerCoords({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
        });
        setShowLocationPicker(false);
        setAlertNotice("Sorted spare parts by your current GPS distance.");
      },
      () => {
        setAlertNotice("Location permission denied; using factory coordinates.");
      }
    );
  };

  const handleMapLocationPick = (loc) => {
    if (loc?.coordinates?.length === 2) {
      setBuyerCoords({
        lat: Number(loc.coordinates[1]),
        lng: Number(loc.coordinates[0]),
      });
      setAlertNotice("Updated buyer coordinates and sorted parts by distance.");
    }
  };

  const handleBack = () => {
    setSelectedSlot(null);
    setShowBookingForm(false);
    setBookingMessage("");
    setBookingDetails({
      fromTime: "",
      toTime: "",
      noOfSlots: 1,
      urgency: "standard",
      paymentMode: "upi",
    });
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
            {buyerOrg?.name
              ? ` (${buyerOrg.name} — ${buyerOrg.industrial_zone})`
              : ""}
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
            <button
              type="button"
              onClick={() => setShowUrgentModal(true)}
              className="nav-btn"
              style={{
                backgroundColor: "#dc3545",
                borderColor: "#dc3545",
                color: "#ffffff",
              }}
            >
              Line Down — Urgent Request
            </button>
          </div>

          {view === "slots" && (
            <>
              {/* Forgiving Search, Category Filter & Buyer Location Distance Controls */}
              <div
                style={{
                  width: "min(100%, 64rem)",
                  background: "rgba(255, 255, 255, 0.96)",
                  border: "0.0625rem solid #e2e8f0",
                  padding: "1.125rem",
                  borderRadius: "0.875rem",
                  boxShadow: "0 0.25rem 0.9rem rgba(15, 23, 42, 0.06)",
                  marginBottom: "0.5rem",
                  display: "flex",
                  flexDirection: "column",
                  gap: "0.75rem",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    flexWrap: "wrap",
                    gap: "0.75rem",
                    alignItems: "center",
                  }}
                >
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search part name, part/model #, or aliases (e.g., 6205, proximity, V-belt)..."
                    aria-label="Search spare parts"
                    className="booking-input"
                    style={{ flex: "2 1 16rem" }}
                  />
                  <select
                    value={selectedCategory}
                    onChange={(e) => setSelectedCategory(e.target.value)}
                    aria-label="Filter by category"
                    className="booking-input"
                    style={{ flex: "1 1 11rem" }}
                  >
                    {PART_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>

                <div
                  style={{
                    display: "flex",
                    flexWrap: "wrap",
                    gap: "0.5rem",
                    alignItems: "center",
                    justifyContent: "space-between",
                  }}
                >
                  <span style={{ fontSize: "0.85rem", color: "#555" }}>
                    {buyerCoords
                      ? `Sorted by distance (km) from ${buyerCoords.lat.toFixed(
                          4
                        )}, ${buyerCoords.lng.toFixed(4)}`
                      : "Set location to sort suppliers by distance (km)"}
                  </span>
                  <div
                    style={{
                      display: "flex",
                      flexWrap: "wrap",
                      gap: "0.5rem",
                    }}
                  >
                    <button
                      type="button"
                      className="nav-btn"
                      style={{ padding: "0.4rem 0.75rem", fontSize: "0.85rem" }}
                      onClick={handleUseGps}
                    >
                      Use GPS Distance
                    </button>
                    <button
                      type="button"
                      className="nav-btn"
                      style={{ padding: "0.4rem 0.75rem", fontSize: "0.85rem" }}
                      onClick={() => setShowLocationPicker((prev) => !prev)}
                    >
                      {showLocationPicker
                        ? "Hide Map Picker"
                        : "Pick Buyer Location"}
                    </button>
                  </div>
                </div>

                {showLocationPicker && (
                  <LocationPicker onLocationChange={handleMapLocationPick} />
                )}
              </div>

              {alertNotice && (
                <p
                  style={{
                    width: "min(100%, 64rem)",
                    background: "#d4edda",
                    color: "#155724",
                    padding: "0.6rem 0.9rem",
                    borderRadius: "0.375rem",
                    fontSize: "0.9rem",
                    fontWeight: 600,
                    textAlign: "center",
                  }}
                >
                  {alertNotice}
                </p>
              )}

              <h3 className="section-title">{t.availableSlots}</h3>
              {slots.length === 0 ? (
                <p>{t.noAvailableSlots}</p>
              ) : (
                <SlotList slots={slots} onSelect={setSelectedSlot} />
              )}

              <UrgentRequestsFeed
                activeOrg={buyerOrg}
                buyerCoords={buyerCoords}
              />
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

        <UrgentRequestModal
          isOpen={showUrgentModal}
          onClose={() => setShowUrgentModal(false)}
          requesterOrg={buyerOrg}
          initialQuery={searchQuery}
          initialCategory={selectedCategory}
          onCreated={(req) =>
            setAlertNotice(
              `Broadcast live: "${req.part_query}"${
                req.is_line_down ? " (LINE DOWN)" : ""
              }`
            )
          }
        />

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
