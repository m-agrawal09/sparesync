import React, { useState, useEffect } from "react";
import axios from "axios";
import LocationPicker from "./LocationPicker";
import "../styles/HostDashboard.css";
import { useLanguage } from "./LanguageContext";
import texts from "../translations/HostDashboard";
import ChatWidget from "./ChatWidget";
const API_BASE_URL = process.env.REACT_APP_BACKEND_URL;
const backendURL = `${API_BASE_URL}/api/slots`;
const uploadURL = `${API_BASE_URL}/api/upload`;


export default function HostDashboard({ userName }) {
  const { language } = useLanguage();


  const t = texts[language];

  const [slots, setSlots] = useState([]);
  const [formData, setFormData] = useState({
    address: "",
    totalSlots: "",
    price: "",
    images: [],   
    qrCode: "",   
  });
  const [location, setLocation] = useState(null);
  const [message, setMessage] = useState("");
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState("");

  const [editingSlotId, setEditingSlotId] = useState(null);
  const [editForm, setEditForm] = useState({
    address: "",
    totalSlots: "",
    availableSlots: "",
    price: "",
    images: [],
    qrCode: "",
    active: true,
  });

  const token = localStorage.getItem("token");
  // Assume the userId is stored in localStorage on login or extracted from token
  const hostId = localStorage.getItem("userId"); // or get from context/state
  // Fetch host's slots on component mount and when token or hostId changes
  useEffect(() => {
    async function fetchSlots() {
      try {
        const res = await axios.get(backendURL, {
          headers: { Authorization: `Bearer ${token}` },
        });
        // Filter slots belonging to current host by comparing hostId
        
        const mySlots = res.data.filter(
          (slot) => slot.host && (
            slot.host.toString() === hostId ||
            (slot.host._id && slot.host._id.toString() === hostId)
          )
        );
        setSlots(mySlots);
        
      } catch (err) {
        console.error("Fetch slots error:", err.response || err);
      }
    }

    if (hostId) fetchSlots();
  }, [token, hostId]);
 
  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  // Upload image to backend, get back fileId, push into images array
  // Upload image to backend, get back fileId, push into images array
  const handleFileChange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const uploadData = new FormData();
    uploadData.append("image", file);

    try {
      setUploading(true);
      setUploadError("");
      const res = await axios.post(uploadURL, uploadData, {
        headers: {
          "Content-Type": "multipart/form-data",
          Authorization: `Bearer ${token}`,
        },
      });
      // res.data.fileId is expected
      // res.data.fileId is expected
      setFormData((prev) => ({
        ...prev,
        images: [...prev.images, res.data.fileId],
      }));
    } catch (err) {
      console.error("Upload failed", err.response || err);
      setUploadError(t.imageUploadFailed);
    } finally {
      setUploading(false);
    }
  };

  const removeImage = async (fileId) => {
    try {
      await axios.delete(`${uploadURL}/delete/${fileId}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setFormData((prev) => ({
        ...prev,
        images: prev.images.filter((id) => id !== fileId),
      }));
    } catch (err) {
      console.error('Failed to delete image', err.response || err);
      setMessage(t.imageDeleteFailed || 'Failed to delete image.');
    }
  };
  
  

  // Upload QR code image, set single fileId string
  const handleQRCodeUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const uploadData = new FormData();
    uploadData.append("image", file);

    try {
      setUploading(true);
      setUploadError("");
      const res = await axios.post(uploadURL, uploadData, {
        headers: {
          "Content-Type": "multipart/form-data",
          Authorization: `Bearer ${token}`,
        },
      });
      setFormData((prev) => ({
        ...prev,
        qrCode: res.data.fileId,
      }));
    } catch (err) {
      console.error("QR upload failed", err.response || err);
      setUploadError(t.qrUploadFailed);
    } finally {
      setUploading(false);
    }
  };

  const handleAddSlot = async (e) => {
    e.preventDefault();
    setMessage("");
    
    if (
      !location ||
      !location.coordinates ||
      !Array.isArray(location.coordinates) ||
      location.coordinates.length !== 2 ||
      location.coordinates.some((coord) => typeof coord !== "number" || isNaN(coord))
    ) {
      setMessage(t.invalidLocation);
      return;
    }

    const totalSlotsNum = Number(formData.totalSlots);
    if (!totalSlotsNum || totalSlotsNum <= 0) {
      setMessage(t.invalidTotalSlots);
      return;
    }

    const priceNum = Number(formData.price);
    if (!priceNum || priceNum <= 0) {
      setMessage(t.invalidPrice);
      return;
    }

    if (!formData.address.trim()) {
      setMessage(t.addressEmpty);
      return;
    }

    const slotData = {
      address: formData.address.trim(),
      totalSlots: totalSlotsNum,
      price: priceNum,
      images: formData.images,  // array of fileIds
      qrCode: formData.qrCode,  // single fileId
      location: {
        type: "Point",
        coordinates: [location.coordinates[0], location.coordinates[1]], // [lng, lat]
      },
      host: hostId,
    };

    console.log("Posting slotData:", slotData);
    console.log(hostId);
    if (!hostId) {
      console.error("Host ID is missing or invalid.");
      setMessage("Supplier / Factory Store ID missing, please login again.");
      return;
    }

    try {
      const res = await axios.post(backendURL, slotData, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setSlots((prev) => [...prev, res.data.slot]);
      setFormData({
        address: "",
        totalSlots: "",
        price: "",
        images: [],
        qrCode: "",
      });
      setLocation(null);
      setMessage(t.slotAdded);
    } catch (err) {
      console.error("Slot creation error:", err.response || err);
      setMessage(err.response?.data?.error || t.failedAddSlot);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm(t.slotDeleteConfirm)) return;
    try {
      await axios.delete(`${backendURL}/${id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setSlots((prev) => prev.filter((slot) => slot._id !== id));
      setMessage(t.slotDeleted);
    } catch (err) {
      console.error(err.response || err);
      setMessage(err.response?.data.error || t.slotDeleteFailed);
    }
  };
  

  const handleEditClick = (slot) => {
    setEditingSlotId(slot._id);
    setEditForm({
      address: slot.address,
      totalSlots: slot.totalSlots,
      availableSlots: slot.availableSlots,
      price: slot.price,
      images: slot.images || [],
      qrCode: slot.qrCode || "",
      active: slot.active,
    });
  };

  const handleEditChange = (e) => {
    const { name, value, type, checked } = e.target;
    setEditForm((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? checked : value,
    }));
  };

  const handleEditSubmit = async (e) => {
    e.preventDefault();
    setMessage("");
    try {
      const payload = {
        ...editForm,
        totalSlots: Number(editForm.totalSlots),
        availableSlots: Number(editForm.availableSlots),
        price: Number(editForm.price),
      };
      const res = await axios.put(`${backendURL}/${editingSlotId}`, payload, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setSlots((prev) =>
        prev.map((s) => (s._id === res.data.slot._id ? res.data.slot : s))
      );
      setMessage(t.slotUpdateSuccess);
      setEditingSlotId(null);
    } catch (err) {
      console.error(err.response || err);
      setMessage(err.response?.data.error || t.slotUpdateFailed);
    }
  };

  return (
    <div className="host-dashboard">
      <h2>{t.hostDashboard}</h2>
      <p>
        {t.welcome}, {userName}
      </p>

      {/* Add Slot Form */}
      <h3 className="section-title">{t.addSlot}</h3>
      <form onSubmit={handleAddSlot} className="slot-form">
        <input
          type="text"
          name="address"
          value={formData.address}
          onChange={handleChange}
          placeholder={t.addressPlaceholder}
          required
          className="form-input"
        />
        <input
          type="number"
          name="totalSlots"
          value={formData.totalSlots}
          onChange={handleChange}
          placeholder={t.totalSlotsPlaceholder}
          required
          className="form-input"
        />
        <input
          type="number"
          name="price"
          value={formData.price}
          onChange={handleChange}
          placeholder={t.pricePlaceholder}
          required
          className="form-input"
        />

        <label>{t.selectLocation}</label>
        <LocationPicker onLocationChange={setLocation} />

        {/* Upload Section */}
        <div className="upload-section">
          <label className="form-label upload-label">{t.uploadImages}</label>
          <input type="file" accept="image/*" onChange={handleFileChange} />
          <div className="uploaded-images">
              {(formData.images || []).map((fileId, idx) => (
              <div key={idx} className="uploaded-image-container">
                <img
                  src={`${API_BASE_URL}/api/upload/${fileId}`}
                  alt={`uploaded ${idx}`}
                  className="uploaded-image"
                />
                <button
                  type="button"
                  onClick={() => removeImage(fileId)}
                  className="remove-image-btn"
                >
                  X
                </button>
              </div>
            ))}
          </div>
        </div>

        <div className="upload-section">
          <label className="form-label upload-label">{t.uploadQRCode}</label>
          <input type="file" accept="image/*" onChange={handleQRCodeUpload} />
          {formData.qrCode && (
            <div className="uploaded-qrcode">
              <img
                src={`${API_BASE_URL}/api/upload/${formData.qrCode}`}
                alt="QR Code"
                className="qr-preview"
              />
              <button
                type="button"
                onClick={() => setFormData({ ...formData, qrCode: "" })}
              >
                Remove
              </button>
            </div>
          )}
        </div>

        {uploading && <p>{t.uploadingFile}</p>}
        {uploadError && <p className={t.errorTextClass}>{uploadError}</p>}

        <button type="submit" className="submit-btn">
          {t.addSlotBtn}
        </button>
      </form>

      {message && (
        <p className={message.includes("Failed") ? t.errorTextClass : t.successTextClass}>
          {message}
        </p>
      )}

      {/* Slot List */}
      <h3 className="section-title">{t.yourParkingSlots}</h3>
      {slots.length === 0 ? (
        <p>{t.noSlots}</p>
      ) : (
        <ul className="slot-list">
          {slots.map((slot) => (
            <li key={slot._id} className="slot-item">
              <h4>{slot.address}</h4>
              <p>
                {t.totalSlotsLabel} {slot.totalSlots}
              </p>
              <p>
                {t.availableSlotsLabel} {slot.availableSlots}
              </p>
              <p>
                {t.pricePerSlotLabel} ₹{slot.price}
              </p>

              {slot.images?.length > 0 && (
                <div className="slot-images">
                  {slot.images.map((fileId, i) => (
                    <img
                      key={i}
                      src={`${API_BASE_URL}/api/upload/${fileId}`}
                      alt={`Part ${i}`}
                      className="slot-preview"
                    />
                  ))}
                </div>
              )}

              <button onClick={() => handleEditClick(slot)} className="edit-btn">
                {t.editBtn}
              </button>
              <button onClick={() => handleDelete(slot._id)} className="delete-btn">
                {t.deleteBtn}
              </button>
            </li>
          ))}
        </ul>
      )}

      {/* Edit Modal */}
      {editingSlotId && (
        <div className="modal">
          <form onSubmit={handleEditSubmit} className="edit-form">
            <input
              name="address"
              value={editForm.address}
              onChange={handleEditChange}
              placeholder={t.addressPlaceholder}
            />
            <input
              name="totalSlots"
              type="number"
              value={editForm.totalSlots}
              onChange={handleEditChange}
              placeholder={t.totalSlotsPlaceholder}
            />
            <input
              name="availableSlots"
              type="number"
              value={editForm.availableSlots}
              onChange={handleEditChange}
              placeholder={t.availableSlotsLabel}
            />
            <input
              name="price"
              type="number"
              value={editForm.price}
              onChange={handleEditChange}
              placeholder={t.pricePlaceholder}
            />
            <label>
              {t.activeLabel}
              <input
                name="active"
                type="checkbox"
                checked={editForm.active}
                onChange={handleEditChange}
              />
            </label>

            <label>{t.qrCodeOptional}</label>
            {editForm.qrCode && (
              <div className="uploaded-qrcode">
                <img
                  src={`${API_BASE_URL}/api/upload/${editForm.qrCode}`}
                  alt="QR Code"
                  className="qr-preview"
                />
                <button
                  type="button"
                  onClick={() => setEditForm({ ...editForm, qrCode: "" })}
                >
                  Remove
                </button>
              </div>
            )}
            <input type="file" accept="image/*" onChange={handleQRCodeUpload} />

            <button type="submit">{t.saveBtn}</button>
            <button type="button" onClick={() => setEditingSlotId(null)}>
              {t.cancelBtn}
            </button>
          </form>
        </div>
      )}
      <ChatWidget />
    </div>
  );
}
