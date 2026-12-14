import React, { useState, useEffect } from "react";
import axios from "axios";
import "../styles/AdminPanel.css";
import { useNavigate } from "react-router-dom";
import AdminMap from './AdminMap';


const API_BASE_URL = process.env.REACT_APP_BACKEND_URL;
const backendURL = `${API_BASE_URL}/api`;

// const [showMap, setShowMap] = useState(false);

export default function AdminPanel() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState("hosts");
  const [hosts, setHosts] = useState([]);
  const [users, setUsers] = useState([]); // NEW: Users state
  const [slots, setSlots] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // Fetch hosts only
  const fetchHosts = async () => {
    try {
      setLoading(true);
      const res = await axios.get(`${backendURL}/admin/hosts`, {
        headers: { Authorization: `Bearer ${localStorage.getItem("token")}` }
      });
      setHosts(res.data);
    } catch (err) {
      console.error("Hosts error:", err.response?.data);
      setError("Failed to fetch suppliers");
    } finally {
      setLoading(false);
    }
  };

  // NEW: Fetch users only
  const fetchUsers = async () => {
    try {
      const res = await axios.get(`${backendURL}/admin/user`, {
        headers: { Authorization: `Bearer ${localStorage.getItem("token")}` }
      });
      setUsers(res.data);
    } catch (err) {
      console.error("Users error:", err.response?.data);
    }
  };

  // Fetch slots
  const fetchSlots = async () => {
    try {
      setLoading(true);
      const res = await axios.get(`${backendURL}/admin/slots`, {
        headers: { Authorization: `Bearer ${localStorage.getItem("token")}` }
      });
      setSlots(res.data);
    } catch (err) {
      console.error("Slots error:", err.response?.data);
      setError("Failed to fetch spare parts");
    } finally {
      setLoading(false);
    }
  };

  // Fetch bookings
  const fetchBookings = async () => {
    try {
      setLoading(true);
      const res = await axios.get(`${backendURL}/admin/bookings`, {
        headers: { Authorization: `Bearer ${localStorage.getItem("token")}` }
      });
      setBookings(res.data);
    } catch (err) {
      console.error("Bookings error:", err.response?.data);
      setError("Failed to fetch part requests");
    } finally {
      setLoading(false);
    }
  };

  // Approve/Reject host
  const updateHostStatus = async (hostId, status) => {
    if (!window.confirm(`Mark ${status} this supplier?`)) return;
    try {
      await axios.put(`${backendURL}/admin/hosts/${hostId}/status`, { status }, {
        headers: { Authorization: `Bearer ${localStorage.getItem("token")}` }
      });
      fetchHosts();
    } catch (err) {
      setError("Failed to update supplier status");
    }
  };

  // NEW: Delete user
  const deleteUser = async (userId) => {
    if (!window.confirm("Delete this buyer?")) return;
    try {
      await axios.delete(`${backendURL}/admin/users/${userId}`, {
        headers: { Authorization: `Bearer ${localStorage.getItem("token")}` }
      });
      fetchUsers();
    } catch (err) {
      setError("Failed to delete buyer");
    }
  };

  // Delete slot
  const deleteSlot = async (slotId) => {
    if (!window.confirm("Delete this spare part?")) return;
    try {
      await axios.delete(`${backendURL}/admin/slots/${slotId}`, {
        headers: { Authorization: `Bearer ${localStorage.getItem("token")}` }
      });
      fetchSlots();
    } catch (err) {
      setError("Failed to delete spare part");
    }
  };

  // Cancel booking
  const cancelBooking = async (bookingId) => {
    if (!window.confirm("Cancel this part request?")) return;
    try {
      await axios.put(`${backendURL}/admin/bookings/${bookingId}/cancel`, {}, {
        headers: { Authorization: `Bearer ${localStorage.getItem("token")}` }
      });
      fetchBookings();
    } catch (err) {
      setError("Failed to cancel part request");
    }
  };

  useEffect(() => {
    const isAdminAuthenticated = localStorage.getItem("adminAuth") === "true";
    if (!isAdminAuthenticated) {
      navigate("/admin-login");
      return;
    }
  }, [navigate]);

  // Add logout function
  const handleLogout = () => {
    localStorage.removeItem("adminAuth");
    navigate("/admin-login");
  };

  useEffect(() => {
    
    if (activeTab === "hosts") {
      fetchHosts();
      fetchUsers(); // Fetch both
    } else if (activeTab === "slots") {
      fetchSlots();
    } else if (activeTab === "bookings") {
      fetchBookings();
    } else if (activeTab === "map") {
      fetchSlots();  // Map needs slots data
    }
  }, [activeTab]);

  return (
    <div className="admin-panel">
      <div className="container">
        <header className="admin-header">
          <h1>Admin Dashboard</h1>
          <button className="logout-btn" onClick={handleLogout}>
            🚪 Logout
          </button>
        </header>

        {error && <div className="error-alert">{error}</div>}

        <nav className="tab-nav">
          <button className={`tab-btn ${activeTab === "hosts" ? "active" : ""}`} onClick={() => setActiveTab("hosts")}>
            Suppliers / Factory Stores & Buyers ({hosts.length + users.length})
          </button>
          <button className={`tab-btn ${activeTab === "slots" ? "active" : ""}`} onClick={() => setActiveTab("slots")}>
            Spare Parts ({slots.length})
          </button>
          <button className={`tab-btn ${activeTab === "bookings" ? "active" : ""}`} onClick={() => setActiveTab("bookings")}>
            Part Requests ({bookings.length})
          </button>
          <button className={`tab-btn ${activeTab === "map" ? "active" : ""}`} onClick={() => setActiveTab("map")}>
            HeatMap ({slots.length})
          </button>
          
        </nav>

        {/* Hosts & Users Tab - Table Format */}
        {activeTab === "hosts" && (
          <div className="tab-content">
            <h2>Account Management</h2>
            {loading ? (
              <div className="loading">Loading...</div>
            ) : (
              <div className="tables-container">
                {/* Hosts Table */}
                <div className="table-section">
                  <h3>🏭 Suppliers / Factory Stores ({hosts.length})</h3>
                  <table className="data-table host-table">
                    <thead>
                      <tr>
                        <th>Name</th>
                        <th>Email</th>
                        <th>Phone</th>
                        <th>Status</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {hosts.map((host) => (
                        <tr key={host._id}>
                          <td>{host.name}</td>
                          <td>{host.email}</td>
                          <td>{host.phone || "N/A"}</td>
                          <td>
                            <span className={`status-badge ${host.status || 'pending'}`}>
                              {host.status?.toUpperCase() || 'PENDING'}
                            </span>
                          </td>
                          <td>
                            {host.status !== 'approved' && (
                              <button className="btn btn-success btn-sm" onClick={() => updateHostStatus(host._id, "approved")}>
                                ✅ Approve
                              </button>
                            )}
                            {host.status !== 'rejected' && (
                              <button className="btn btn-danger btn-sm" onClick={() => updateHostStatus(host._id, "rejected")}>
                                ❌ Reject
                              </button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Users Table */}
                <div className="table-section">
                  <h3>🛠️ Buyers / Maintenance Teams ({users.length})</h3>
                  <table className="data-table user-table">
                    <thead>
                      <tr>
                        <th>Name</th>
                        <th>Email</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {users.map((user) => (
                        <tr key={user._id}>
                          <td>{user.name}</td>
                          <td>{user.email}</td>
                          <td>
                            <button className="btn btn-secondary btn-sm" onClick={() => deleteUser(user._id)}>
                              🗑️ Delete
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Slots Tab - Table Format */}
        {activeTab === "slots" && (
          <div className="tab-content">
            <h2>All Spare Parts Inventory</h2>
            {loading ? (
              <div className="loading">Loading spare parts...</div>
            ) : slots.length === 0 ? (
              <div className="empty-state">No spare parts found</div>
            ) : (
              <table className="data-table slots-table">
                <thead>
                  <tr>
                    <th>Image</th>
                    <th>Part / Location</th>
                    <th>Inventory</th>
                    <th>Price</th>
                    <th>Supplier / Factory Store</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {/* {slots.images.map((fileId) => (
                  <img
                    key={fileId}
                    src={`${API_BASE_URL}/api/upload/${fileId}`}
                    alt="Parking Slot"
                    className="slot-image"
                    onError={(e) => (e.target.style.display = 'none')} // Hide broken images gracefully
                  />
                ))} */}
                  
                  {slots.map((slot) => (
                    <tr key={slot._id}>
                      <td>
  <img 
    src={`${API_BASE_URL}/api/upload/${slot.images[0]}`} 
    alt={`${slot.address}`} 
    className="slot-thumb"
    onError={(e) => {
      e.target.src = '/placeholder-parking.jpg'; // Add placeholder
    }}
  />
</td>
                      <td className="slot-address">{slot.address}</td>
                      <td>
                        <span className="slot-count">
                          {slot.availableSlots}/{slot.totalSlots}
                        </span>
                      </td>
                      <td>₹{slot.price}/day</td>
                      <td>{slot.host?.name || "N/A"}</td>
                      <td>
                        <button className="btn btn-danger btn-sm" onClick={() => deleteSlot(slot._id)}>
                          Delete
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}

        {/* Bookings Tab - Keep Existing Table */}
        {activeTab === "bookings" && (
          <div className="tab-content">
            <h2>Part Request History</h2>
            {loading ? (
              <div className="loading">Loading part requests...</div>
            ) : bookings.length === 0 ? (
              <div className="empty-state">No part requests found</div>
            ) : (
              <table className="data-table bookings-table">
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Buyer / Maintenance Team</th>
                    <th>Location</th>
                    <th>Dates</th>
                    <th>Qty</th>
                    <th>Amount</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {bookings.map((booking) => (
                    <tr key={booking._id}>
                      <td>{booking._id.slice(-8)}</td>
                      <td>{booking.user?.name}</td>
                      <td>{booking.parkingSlot?.address}</td>
                      <td>
                        {new Date(booking.fromTime).toLocaleDateString()} -{' '}
                        {new Date(booking.toTime).toLocaleDateString()}
                      </td>
                      <td>{booking.noOfSlots}</td>
                      <td>₹{booking.totalAmount}</td>
                      <td>
                        <span className={`status-badge ${booking.status}`}>
                          {booking.status}
                        </span>
                      </td>
                      <td>
                        {booking.status !== "cancelled" && (
                          <button className="btn btn-danger btn-sm" onClick={() => cancelBooking(booking._id)}>
                            Cancel
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}
        {activeTab === "map" && (
        <div className="tab-content">
          <AdminMap slots={slots} token={localStorage.getItem("token")} />
        </div>
        )}
      </div>
    </div>
  );
}