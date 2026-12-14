import React, { useEffect, useState } from "react";
import axios from "axios";
import "../styles/MyBookings.css";
import { useLanguage } from "./LanguageContext";
import texts from "../translations/MyBookings";
const API_BASE_URL = process.env.REACT_APP_BACKEND_URL;
export default function MyBookings() {
  const { language } = useLanguage();

 
  const t = texts[language];

  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [confirmModal, setConfirmModal] = useState(null); // For confirmation modal

  useEffect(() => {
    const fetchBookings = async () => {
      try {
        const token = localStorage.getItem("token");
        if (!token) throw new Error("Authentication token missing");

        const res = await axios.get(`${API_BASE_URL}/api/booking/mybookings`, {
          headers: { Authorization: `Bearer ${token}` },
        });

        if (!Array.isArray(res.data)) {
          throw new Error("Invalid data format received");
        }

        setBookings(res.data);
      } catch (err) {
        console.error("Fetch bookings error:", err);
        setError(t.error);
      } finally {
        setLoading(false);
      }
    };

    fetchBookings();
  }, [t.error]);

  const validBookings = bookings.filter((b) => b && b.parkingSlot);

  if (loading) return <p className="bookings-loading">{t.loading}</p>;
  if (error) return <p className="bookings-error">{error}</p>;
  if (validBookings.length === 0) return <p className="bookings-empty">{t.noBookings}</p>;

  return (
    <div className="bookings-container">
      <h3 className="bookings-title">{t.myBookings}</h3>
      {message && <p className="bookings-message">{message}</p>}
      <ul className="bookings-list">
        {validBookings.map((booking) => {
          const slotAddress = booking.parkingSlot?.address || t.unknown;
          const fromTime = booking.fromTime ? new Date(booking.fromTime).toLocaleString() : "N/A";
          const toTime = booking.toTime ? new Date(booking.toTime).toLocaleString() : "N/A";
          const status = booking.status || t.unknown;

          return (
            <li key={booking._id} className="booking-card">
              <p>
                <strong>{t.address}</strong> {slotAddress}
              </p>
              <p>
                <strong>{t.from}</strong> {fromTime}
              </p>
              <p>
                <strong>{t.to}</strong> {toTime}
              </p>
              <p>
                <strong>{t.slotsBooked}</strong> {booking.noOfSlots ?? "N/A"}
              </p>
              <p>
                <strong>{t.totalPaid}</strong> ₹{booking.totalAmount ?? "N/A"}
              </p>
              <p className={`booking-status ${status.toLowerCase()}`}>
                <strong>{t.status}</strong> {status}
              </p>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
