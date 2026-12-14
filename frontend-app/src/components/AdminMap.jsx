// src/components/AdminMap.jsx
import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { MapContainer, TileLayer, Marker, Popup, Icon } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';
import '../styles/AdminPanel.css'; // Reuse existing styles

// Custom Icons
const greenIcon = new L.Icon({
  iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-green.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/0.7.7/images/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
});

const redIcon = new L.Icon({
  iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-red.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/0.7.7/images/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
});

const AdminMap = ({ slots, token }) => {
  const [bookedSlots, setBookedSlots] = useState([]);
  const [loading, setLoading] = useState(true);

  const API_BASE_URL = process.env.REACT_APP_BACKEND_URL;
  const backendURL = `${API_BASE_URL}/api`;

  useEffect(() => {
    const fetchBookedSlots = async () => {
      try {
        const res = await axios.get(`${backendURL}/admin/booked-slots-map`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        setBookedSlots(res.data);
      } catch (err) {
        console.error("Booked slots error:", err);
      } finally {
        setLoading(false);
      }
    };

    if (token) {
      fetchBookedSlots();
    }
  }, [token]);

  const totalSlots = slots.filter(slot => slot.location).length;
  const totalBooked = bookedSlots.length;

  if (loading) {
    return <div className="loading">Loading map...</div>;
  }

  return (
    <div className="admin-map-section">
      <div className="map-stats">
        <span>🟢 In Stock: {totalSlots - totalBooked}</span>
        <span>🔴 Held / Requested: {totalBooked}</span>
        <span>📍 Total: {totalSlots}</span>
      </div>
      
      <div className="map-legend">
        <span className="legend-item">
          <div className="legend-green"></div> Available Spare Parts
        </span>
        <span className="legend-item">
          <div className="legend-red"></div> Requested / Held Parts
        </span>
      </div>

      <div className="map-container">
        <MapContainer
          center={[21.1458, 79.0882]} // Nagpur / Vidarbha region
          zoom={5}
          style={{ height: '70vh', width: '100%' }}
          className="admin-map"
        >
          <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />

          {/* 🟢 GREEN - Available Slots */}
          {slots
            .filter(slot => slot.location)
            .map(slot => (
              <Marker 
                key={`green-${slot._id}`} 
                position={[slot.location.coordinates[1], slot.location.coordinates[0]]}
                icon={greenIcon}
              >
                <Popup>
                  <div className="popup-content">
                    <h4>✅ Available</h4>
                    <p><strong>{slot.address}</strong></p>
                    <p>Supplier / Factory Store: {slot.host?.name}</p>
                    <p className="available-slots">
                      ⚙️ {slot.availableSlots}/{slot.totalSlots}
                    </p>
                    <p>💰 ₹{slot.price}/unit</p>
                  </div>
                </Popup>
              </Marker>
            ))}

          {/* 🔴 RED - Booked Slots */}
          {bookedSlots.map(slot => (
            <Marker 
              key={`red-${slot._id}`} 
              position={[slot.location.coordinates[1], slot.location.coordinates[0]]}
              icon={redIcon}
            >
              <Popup>
                <div className="popup-content booked">
                  <h4>🔴 Held / Requested</h4>
                  <p><strong>{slot.address}</strong></p>
                  <p>Supplier / Factory Store: {slot.host?.name}</p>
                  <p className="booked-slots">
                    🚨 {slot.currentBookings} requests
                  </p>
                  <p>💰 ₹{slot.price}/unit</p>
                </div>
              </Popup>
            </Marker>
          ))}
        </MapContainer>
      </div>
    </div>
  );
};

export default AdminMap;
