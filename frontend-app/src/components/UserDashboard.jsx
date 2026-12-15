import React, { useState, useEffect, useCallback, useMemo } from "react";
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
  listOrganizations,
} from "../services/orgService";
import { searchPublicParts } from "../services/partsService";
import {
  listBillsForOrg,
  listHoldOrdersForOrg,
} from "../services/billingService";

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
  const [onlyInStock, setOnlyInStock] = useState(true);
  const [nearbyPriority, setNearbyPriority] = useState(false);
  const [verifiedOnly, setVerifiedOnly] = useState(false);
  const [viewMode, setViewMode] = useState("grid");
  const [showLocationPicker, setShowLocationPicker] = useState(false);
  const [showUrgentModal, setShowUrgentModal] = useState(false);

  const [urgentSummary, setUrgentSummary] = useState({
    totalOpen: 0,
    allZonesOpen: 0,
    lineDownCount: 0,
  });
  const [urgentBannerDismissed, setUrgentBannerDismissed] = useState(false);
  const [myRequestsCount, setMyRequestsCount] = useState(0);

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

    async function loadBuyerOrgAndCounts() {
      try {
        let org = null;
        if (isSupabaseConfigured && supabase) {
          const {
            data: { user },
          } = await supabase.auth.getUser();
          if (user?.id) {
            org = await getOrganizationByOwner(user.id);
          }
          if (!org) {
            const orgs = await listOrganizations();
            org = orgs.find((o) => o.role === "factory") || orgs[0] || null;
          }
        } else {
          org = getActiveDemoOrganization();
        }
        if (!active) return;
        setBuyerOrg(org);
        if (org && typeof org.lat === "number" && typeof org.lng === "number") {
          setBuyerCoords({ lat: org.lat, lng: org.lng });
        }

        const currentUserId = localStorage.getItem("userId") || "demo-buyer";
        const [holdOrders, orgBills] = await Promise.all([
          listHoldOrdersForOrg(org?.id, currentUserId),
          listBillsForOrg(org?.id, currentUserId),
        ]);
        if (active) {
          const buyerOrders = holdOrders.filter(
            (o) =>
              (org?.id && o.buyer_org_id === org.id) ||
              (currentUserId && o.buyer_user_id === currentUserId)
          );
          const buyerBills = orgBills.filter(
            (b) =>
              (org?.id && b.buyer_org_id === org.id) ||
              (currentUserId && b.buyer_user_id === currentUserId)
          );
          setMyRequestsCount(buyerOrders.length + buyerBills.length);
        }
      } catch (err) {
        console.error("Failed to resolve buyer organization:", err);
      }
    }

    loadBuyerOrgAndCounts();
    return () => {
      active = false;
    };
  }, [view]);

  const fetchPublicParts = useCallback(async () => {
    setError(null);
    try {
      const results = await searchPublicParts({
        query: searchQuery,
        category: selectedCategory,
        onlyAvailable: onlyInStock,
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
  }, [searchQuery, selectedCategory, onlyInStock, buyerCoords, t.loadError]);

  useEffect(() => {
    fetchPublicParts();
  }, [fetchPublicParts]);

  const displayedSlots = useMemo(() => {
    let list = verifiedOnly
      ? slots.filter((part) => Boolean(part.is_verified))
      : [...slots];

    if (nearbyPriority) {
      list.sort((a, b) => {
        const dA =
          typeof a.distance_km === "number"
            ? a.distance_km
            : Number.POSITIVE_INFINITY;
        const dB =
          typeof b.distance_km === "number"
            ? b.distance_km
            : Number.POSITIVE_INFINITY;
        return dA - dB;
      });
    }
    return list;
  }, [slots, verifiedOnly, nearbyPriority]);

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
        setNearbyPriority(true);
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
      setNearbyPriority(true);
      setAlertNotice("Updated buyer coordinates and sorted parts by distance.");
    }
  };

  const handleNearbyToggle = () => {
    setNearbyPriority((prev) => {
      const next = !prev;
      if (next && !buyerCoords) {
        setShowLocationPicker(true);
      }
      return next;
    });
  };

  const scrollToUrgentFeed = () => {
    const scrollNow = () => {
      const target = document.getElementById("urgent-requests-feed");
      if (target) {
        target.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    };
    if (view !== "slots") {
      setView("slots");
      setTimeout(scrollNow, 100);
      return;
    }
    scrollNow();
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

  if (loading) {
    return (
      <div className="dashboard-container">
        <div className="dashboard-shell">
          <p className="dashboard-empty-state">{t.loadingSlots}</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="dashboard-container">
        <div className="dashboard-shell">
          <p className="dashboard-empty-state" style={t.bookingErrorColor}>
            {error}
          </p>
        </div>
      </div>
    );
  }

  if (!selectedSlot) {
    return (
      <>
        <div className="dashboard-container">
          <div className="dashboard-shell">
            {/* Structured Left-Aligned Dashboard Header + Segmented Tabs */}
            <section className="dashboard-header-block">
              <div className="dashboard-title-group">
                <h2 className="dashboard-title">{t.userDashboard}</h2>
                <p className="dashboard-welcome">
                  <span>
                    {t.welcome}, {userName}
                  </span>
                  {buyerOrg?.name && (
                    <span className="dashboard-org-chip">
                      {buyerOrg.name} • {buyerOrg.industrial_zone}
                    </span>
                  )}
                </p>
              </div>

              <div
                className="segmented-tabs"
                role="tablist"
                aria-label="Dashboard Views"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={view === "slots"}
                  onClick={() => setView("slots")}
                  className={`seg-tab-btn ${view === "slots" ? "active" : ""}`}
                >
                  <span>{t.availableSlots}</span>
                  <span className="seg-count-pill">{displayedSlots.length}</span>
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={view === "bookings"}
                  onClick={() => setView("bookings")}
                  className={`seg-tab-btn ${
                    view === "bookings" ? "active" : ""
                  }`}
                >
                  <span>{t.myBookings}</span>
                  <span className="seg-count-pill">{myRequestsCount}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowUrgentModal(true)}
                  className="seg-tab-btn urgent-trigger"
                >
                  <span>Line Down - Urgent Request</span>
                  <span className="seg-count-pill urgent">
                    {urgentSummary.allZonesOpen}
                  </span>
                </button>
              </div>
            </section>

            {/* Pinned Urgent Banner for immediate Line Down visibility */}
            {urgentSummary.allZonesOpen > 0 && !urgentBannerDismissed && (
              <div
                className="pinned-urgent-banner"
                role="status"
                aria-live="polite"
              >
                <div className="pinned-urgent-info">
                  <span className="pinned-urgent-tag">Urgent Alert</span>
                  <span>
                    {urgentSummary.allZonesOpen} urgent request
                    {urgentSummary.allZonesOpen === 1 ? "" : "s"} nearby -{" "}
                    {urgentSummary.lineDownCount} Line Down
                  </span>
                </div>
                <div className="pinned-urgent-actions">
                  <button
                    type="button"
                    className="banner-btn-primary"
                    onClick={scrollToUrgentFeed}
                  >
                    View Urgent Feed ↓
                  </button>
                  <button
                    type="button"
                    className="banner-btn-outline"
                    onClick={() => setShowUrgentModal(true)}
                  >
                    + Broadcast Line Down
                  </button>
                  <button
                    type="button"
                    className="banner-dismiss-btn"
                    onClick={() => setUrgentBannerDismissed(true)}
                    aria-label="Dismiss urgent banner"
                  >
                    Dismiss
                  </button>
                </div>
              </div>
            )}

            {alertNotice && (
              <p className="dashboard-notice-banner">{alertNotice}</p>
            )}

            {view === "slots" && (
              <>
                {/* Unified Search, Filter & Grid/List Toolbar */}
                <div className="catalog-toolbar">
                  <div className="toolbar-primary-row">
                    <input
                      id="catalog-search"
                      name="catalogSearch"
                      type="search"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search parts by name, part number, OEM, category, vendor..."
                      aria-label="Search spare parts"
                      className="toolbar-search-input"
                    />
                    <select
                      id="catalog-category"
                      name="catalogCategory"
                      value={selectedCategory}
                      onChange={(e) => setSelectedCategory(e.target.value)}
                      aria-label="Filter by category"
                      className="toolbar-category-select"
                    >
                      {PART_CATEGORIES.map((cat) => (
                        <option key={cat} value={cat}>
                          {cat === "All" ? "All Categories" : cat}
                        </option>
                      ))}
                    </select>

                    <div className="toolbar-filter-pills">
                      <button
                        type="button"
                        onClick={() => setOnlyInStock((prev) => !prev)}
                        className={`quick-filter-pill ${
                          onlyInStock ? "active" : ""
                        }`}
                      >
                        In Stock Only
                      </button>
                      <button
                        type="button"
                        onClick={handleNearbyToggle}
                        className={`quick-filter-pill ${
                          nearbyPriority ? "active" : ""
                        }`}
                      >
                        Nearby / Fast Dispatch
                      </button>
                      <button
                        type="button"
                        onClick={() => setVerifiedOnly((prev) => !prev)}
                        className={`quick-filter-pill ${
                          verifiedOnly ? "active" : ""
                        }`}
                      >
                        Verified OEM
                      </button>
                    </div>

                    <div
                      className="view-toggle-group"
                      role="group"
                      aria-label="Catalog View Mode"
                    >
                      <button
                        type="button"
                        onClick={() => setViewMode("grid")}
                        className={`view-toggle-btn ${
                          viewMode === "grid" ? "active" : ""
                        }`}
                      >
                        Grid
                      </button>
                      <button
                        type="button"
                        onClick={() => setViewMode("list")}
                        className={`view-toggle-btn ${
                          viewMode === "list" ? "active" : ""
                        }`}
                      >
                        List
                      </button>
                    </div>
                  </div>

                  <div className="toolbar-location-bar">
                    <span>
                      {buyerCoords
                        ? `Distance ranking active (${buyerCoords.lat.toFixed(
                            4
                          )}, ${buyerCoords.lng.toFixed(4)})`
                        : "Use GPS or map pin to rank nearest industrial zones (km)"}
                    </span>
                    <div className="toolbar-location-actions">
                      <button
                        type="button"
                        className="toolbar-mini-btn"
                        onClick={handleUseGps}
                      >
                        Use GPS Distance
                      </button>
                      <button
                        type="button"
                        className="toolbar-mini-btn"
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

                {/* Spare Parts Catalog */}
                <div className="catalog-section-header">
                  <h3 className="section-title">{t.availableSlots}</h3>
                  <span className="catalog-result-count">
                    Showing {displayedSlots.length} spare part
                    {displayedSlots.length === 1 ? "" : "s"}
                  </span>
                </div>

                {displayedSlots.length === 0 ? (
                  <p className="dashboard-empty-state">
                    {t.noAvailableSlots}
                  </p>
                ) : (
                  <SlotList
                    slots={displayedSlots}
                    onSelect={setSelectedSlot}
                    viewMode={viewMode}
                  />
                )}

                {/* Full Live Urgent Requests Feed */}
                <UrgentRequestsFeed
                  activeOrg={buyerOrg}
                  buyerCoords={buyerCoords}
                  onUrgentSummaryChange={setUrgentSummary}
                />
              </>
            )}

            {view === "bookings" && (
              <>
                <MyBookings />
                <button
                  type="button"
                  onClick={() => setView("slots")}
                  className="back-btn"
                >
                  {t.backToSlots}
                </button>
                <UrgentRequestsFeed
                  activeOrg={buyerOrg}
                  buyerCoords={buyerCoords}
                  onUrgentSummaryChange={setUrgentSummary}
                />
              </>
            )}
          </div>
        </div>

        <UrgentRequestModal
          isOpen={showUrgentModal}
          onClose={() => setShowUrgentModal(false)}
          requesterOrg={buyerOrg}
          initialQuery={searchQuery}
          initialCategory={selectedCategory}
          onCreated={(req) => {
            setUrgentBannerDismissed(false);
            setAlertNotice(
              `Broadcast live: "${req.part_query}"${
                req.is_line_down ? " (LINE DOWN)" : ""
              }`
            );
          }}
        />

        {/* Chat widget docked cleanly bottom-right */}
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
      <ChatWidget />
    </>
  );
}
