import React, { useState, useEffect, useRef } from "react";
import axios from "axios";
import LocationPicker from "./LocationPicker";
import UrgentRequestsFeed from "./search-requests/UrgentRequestsFeed";
import BillingModal from "./billing/BillingModal";
import BillsHistoryView from "./billing/BillsHistoryView";
import "../styles/HostDashboard.css";
import { useLanguage } from "./LanguageContext";
import texts from "../translations/HostDashboard";
import ChatWidget from "./ChatWidget";
import { isSupabaseConfigured, supabase } from "../lib/supabaseClient";
import {
  getActiveDemoOrganization,
  getOrganizationByOwner,
  listOrganizations,
  setActiveDemoOrganization,
} from "../services/orgService";
import {
  addSparePart,
  adjustPartStock,
  bulkImportCsv,
  deleteSparePart,
  listOrgInventory,
  updateSparePart,
} from "../services/partsService";
import {
  listBillsForOrg,
  listHoldOrdersForOrg,
} from "../services/billingService";

const API_BASE_URL = process.env.REACT_APP_BACKEND_URL;
const uploadURL = `${API_BASE_URL}/api/upload`;

const PART_CATEGORIES = [
  "Bearings",
  "Proximity Sensors",
  "V-Belts",
  "Solenoid Valves",
  "PLC Modules",
  "Motors & Drives",
  "Hydraulics & Seals",
  "Fasteners & Other",
];

const CATEGORY_FALLBACK_IMAGES = {
  Bearings: "/part-images/bearings.jpg",
  "Proximity Sensors": "/part-images/proximity-sensors.jpg",
  "V-Belts": "/part-images/v-belts.jpg",
  "Solenoid Valves": "/part-images/solenoid-valves.jpg",
  "PLC Modules": "/part-images/plc-modules.jpg",
};

const PAYMENT_MODE_LABELS = {
  upi: "UPI",
  challan: "Challan / Pickup",
  gateway: "Online Gateway",
};

const INITIAL_PART_FORM = {
  part_name: "",
  part_number: "",
  category: "Bearings",
  aliases: "",
  quantity: "",
  unit_price: "",
  images: [],
  qrCode: "",
};

export default function HostDashboard({ userName }) {
  const { language } = useLanguage();
  const t = texts[language] || texts.en;
  const csvInputRef = useRef(null);

  const [activeOrg, setActiveOrg] = useState(null);
  const [parts, setParts] = useState([]);
  const [formData, setFormData] = useState(INITIAL_PART_FORM);
  const [location, setLocation] = useState(null);
  const [message, setMessage] = useState("");
  const [isErrorMessage, setIsErrorMessage] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [importingCsv, setImportingCsv] = useState(false);
  const [uploadError, setUploadError] = useState("");

  const [editingPartId, setEditingPartId] = useState(null);
  const [editForm, setEditForm] = useState({
    part_name: "",
    part_number: "",
    category: "Bearings",
    aliases: "",
    quantity: "",
    unit_price: "",
    qrCode: "",
  });

  const [stockModalPart, setStockModalPart] = useState(null);
  const [stockDelta, setStockDelta] = useState("1");
  const [holdOrders, setHoldOrders] = useState([]);
  const [bills, setBills] = useState([]);
  const [billingOrder, setBillingOrder] = useState(null);

  const token = localStorage.getItem("token");

  const showStatus = (text, isError = false) => {
    setMessage(text);
    setIsErrorMessage(isError);
  };

  useEffect(() => {
    let active = true;

    async function loadOrganizationAndInventory() {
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
            org = orgs[0] || null;
          }
        } else {
          org = getActiveDemoOrganization();
          if (org?.id) {
            setActiveDemoOrganization(org.id);
          }
        }

        if (!active) return;
        setActiveOrg(org);

        if (org?.id) {
          const [inventory, orders, orgBills] = await Promise.all([
            listOrgInventory(org.id),
            listHoldOrdersForOrg(org.id),
            listBillsForOrg(org.id),
          ]);
          if (active) {
            setParts(inventory);
            setHoldOrders(
              orders.filter(
                (o) => o.seller_org_id === org.id && o.status === "pending"
              )
            );
            setBills(orgBills.filter((b) => b.seller_org_id === org.id));
          }
        }
      } catch (err) {
        console.error("Failed to load inventory:", err);
        if (active) {
          showStatus(
            err.message || "Failed to load spare parts inventory.",
            true
          );
        }
      }
    }

    loadOrganizationAndInventory();
    return () => {
      active = false;
    };
  }, []);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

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
      console.error("Failed to delete image", err.response || err);
      showStatus(t.imageDeleteFailed || "Failed to delete image.", true);
    }
  };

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
      if (editingPartId) {
        setEditForm((prev) => ({ ...prev, qrCode: res.data.fileId }));
      } else {
        setFormData((prev) => ({ ...prev, qrCode: res.data.fileId }));
      }
    } catch (err) {
      console.error("QR upload failed", err.response || err);
      setUploadError(t.qrUploadFailed);
    } finally {
      setUploading(false);
    }
  };

  const handleAddPart = async (e) => {
    e.preventDefault();
    showStatus("");

    if (!activeOrg?.id) {
      showStatus("Organization profile missing. Please re-login.", true);
      return;
    }

    if (!formData.part_name.trim() || !formData.part_number.trim()) {
      showStatus("Part name and part number are required.", true);
      return;
    }

    const quantityNum = Number.parseInt(formData.quantity, 10);
    if (Number.isNaN(quantityNum) || quantityNum < 0) {
      showStatus(t.invalidTotalSlots, true);
      return;
    }

    const priceNum = Number(formData.unit_price);
    if (Number.isNaN(priceNum) || priceNum < 0) {
      showStatus(t.invalidPrice, true);
      return;
    }

    try {
      const created = await addSparePart(activeOrg.id, {
        part_name: formData.part_name,
        part_number: formData.part_number,
        category: formData.category,
        aliases: formData.aliases,
        quantity: quantityNum,
        unit_price: priceNum,
      });

      setParts((prev) => [created, ...prev]);
      setFormData(INITIAL_PART_FORM);
      setLocation(null);
      showStatus(t.slotAdded, false);
    } catch (err) {
      console.error("Add spare part error:", err);
      showStatus(err.message || t.failedAddSlot, true);
    }
  };

  const handleCsvImport = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = "";

    if (!activeOrg?.id) {
      showStatus("Organization profile missing. Please re-login.", true);
      return;
    }

    try {
      setImportingCsv(true);
      showStatus("");
      const inserted = await bulkImportCsv(activeOrg.id, file);
      setParts((prev) => [...inserted, ...prev]);
      showStatus(
        `Imported ${inserted.length} spare part${inserted.length === 1 ? "" : "s"} from CSV.`,
        false
      );
    } catch (err) {
      console.error("CSV import error:", err);
      showStatus(err.message || "Failed to import CSV rows.", true);
    } finally {
      setImportingCsv(false);
    }
  };

  const handleDelete = async (partId) => {
    if (!window.confirm(t.slotDeleteConfirm)) return;
    if (!activeOrg?.id) return;

    try {
      await deleteSparePart(activeOrg.id, partId);
      setParts((prev) => prev.filter((p) => p.id !== partId));
      showStatus(t.slotDeleted, false);
    } catch (err) {
      console.error("Delete spare part error:", err);
      showStatus(err.message || t.slotDeleteFailed, true);
    }
  };

  const handleEditClick = (part) => {
    setEditingPartId(part.id);
    setEditForm({
      part_name: part.part_name || "",
      part_number: part.part_number || "",
      category: part.category || "Bearings",
      aliases: Array.isArray(part.aliases)
        ? part.aliases.join(", ")
        : part.aliases || "",
      quantity: part.quantity ?? 0,
      unit_price: part.unit_price ?? 0,
      qrCode: "",
    });
  };

  const handleEditChange = (e) => {
    const { name, value } = e.target;
    setEditForm((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleEditSubmit = async (e) => {
    e.preventDefault();
    showStatus("");
    if (!activeOrg?.id || !editingPartId) return;

    try {
      const updated = await updateSparePart(activeOrg.id, editingPartId, {
        part_name: String(editForm.part_name || "").trim(),
        part_number: String(editForm.part_number || "").trim(),
        category: String(editForm.category || "Bearings").trim(),
        aliases: editForm.aliases,
        quantity: Number.parseInt(editForm.quantity, 10) || 0,
        unit_price: Number(editForm.unit_price) || 0,
      });

      setParts((prev) =>
        prev.map((p) => (p.id === updated.id ? updated : p))
      );
      showStatus(t.slotUpdateSuccess, false);
      setEditingPartId(null);
    } catch (err) {
      console.error("Edit spare part error:", err);
      showStatus(err.message || t.slotUpdateFailed, true);
    }
  };

  const openStockModal = (part) => {
    setStockModalPart(part);
    setStockDelta("1");
  };

  const handleQuickAddStock = async (e) => {
    e.preventDefault();
    if (!activeOrg?.id || !stockModalPart) return;

    const delta = Number.parseInt(stockDelta, 10);
    if (!delta || delta <= 0) {
      showStatus("Please enter a positive stock quantity to add.", true);
      return;
    }

    try {
      const updated = await adjustPartStock(
        activeOrg.id,
        stockModalPart.id,
        delta
      );
      setParts((prev) =>
        prev.map((p) => (p.id === updated.id ? updated : p))
      );
      showStatus(
        `Added +${delta} units to ${updated.part_name} (New internal stock: ${updated.quantity}).`,
        false
      );
      setStockModalPart(null);
      setStockDelta("1");
    } catch (err) {
      console.error("Quick stock adjustment error:", err);
      showStatus(err.message || "Failed to log incoming stock.", true);
    }
  };

  return (
    <div className="host-dashboard">
      <h2>{t.hostDashboard}</h2>
      <p>
        {t.welcome}, {userName}
        {activeOrg?.name ? ` (${activeOrg.name} — ${activeOrg.industrial_zone})` : ""}
      </p>

      {/* Add Spare Part Form */}
      <h3 className="section-title">{t.addSlot}</h3>
      <form onSubmit={handleAddPart} className="slot-form">
        <input
          type="text"
          name="part_name"
          value={formData.part_name}
          onChange={handleChange}
          placeholder="Part Name (e.g., SKF Deep Groove Ball Bearing 6205-2RS)"
          required
          className="form-input"
        />
        <input
          type="text"
          name="part_number"
          value={formData.part_number}
          onChange={handleChange}
          placeholder="Part / Model Number (e.g., SKF-6205-2RS1)"
          required
          className="form-input"
        />
        <select
          name="category"
          value={formData.category}
          onChange={handleChange}
          aria-label="Part Category"
          className="form-input"
        >
          {PART_CATEGORIES.map((cat) => (
            <option key={cat} value={cat}>
              {cat}
            </option>
          ))}
        </select>
        <input
          type="text"
          name="aliases"
          value={formData.aliases}
          onChange={handleChange}
          placeholder="Aliases (comma-separated, e.g., 6205 bearing, sealed bearing)"
          className="form-input"
        />
        <input
          type="number"
          name="quantity"
          min="0"
          value={formData.quantity}
          onChange={handleChange}
          placeholder="Internal Stock Quantity (Private)"
          required
          className="form-input"
        />
        <input
          type="number"
          name="unit_price"
          min="0"
          step="0.01"
          value={formData.unit_price}
          onChange={handleChange}
          placeholder="Unit Price (₹)"
          required
          className="form-input"
        />

        <label>{t.selectLocation}</label>
        <LocationPicker onLocationChange={setLocation} />
        {location?.coordinates && (
          <p>
            Store Coordinates: {location.coordinates[1].toFixed(4)},{" "}
            {location.coordinates[0].toFixed(4)}
          </p>
        )}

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

        <input
          ref={csvInputRef}
          type="file"
          accept=".csv,text/csv"
          onChange={handleCsvImport}
          style={{ display: "none" }}
          aria-label="Import Spare Parts CSV"
        />

        <div style={{ display: "flex", flexWrap: "wrap", gap: "0.75rem" }}>
          <button
            type="submit"
            className="submit-btn"
            style={{ flex: "1 1 12rem" }}
          >
            {t.addSlotBtn}
          </button>
          <button
            type="button"
            className="submit-btn"
            style={{ flex: "1 1 12rem" }}
            disabled={importingCsv}
            onClick={() => csvInputRef.current?.click()}
          >
            {importingCsv ? "Importing CSV..." : "Import CSV"}
          </button>
        </div>
      </form>

      {message && (
        <p className={isErrorMessage ? t.errorTextClass : t.successTextClass}>
          {message}
        </p>
      )}

      {/* Live Incoming Urgent / Line Down Requests in Same Industrial Zone */}
      <UrgentRequestsFeed activeOrg={activeOrg} />

      {/* Pending Part Hold Orders Awaiting Approval & Bill / Challan Generation */}
      <h3 className="section-title">Pending Hold Orders (Bill & Challan)</h3>
      {holdOrders.length === 0 ? (
        <p className="hold-empty-card">
          No pending hold orders awaiting approval.
        </p>
      ) : (
        <ul className="hold-orders-grid">
          {holdOrders.map((order) => {
            const isLineDownOrder = order.urgency === "line_down";
            const partNum = order.part_number || order.part?.part_number;
            const unitPrice = Number(
              order.unit_price ?? order.part?.unit_price ?? 0
            );
            const qty = Number(order.qty_needed || 1);
            const estTotal = Math.round(unitPrice * qty * 100) / 100;
            const paymentLabel =
              PAYMENT_MODE_LABELS[order.payment_mode] ||
              order.payment_mode ||
              "UPI";

            return (
              <li
                key={order.id}
                className={`hold-order-card ${
                  isLineDownOrder ? "line-down" : "standard"
                }`}
              >
                <div className="hold-order-header">
                  <span
                    className={`hold-urgency-pill ${
                      isLineDownOrder ? "line-down" : "standard"
                    }`}
                  >
                    {isLineDownOrder ? "Line Down" : "Standard Hold"}
                  </span>
                  <span className="hold-payment-pill">{paymentLabel}</span>
                </div>

                <h4 className="hold-order-title">
                  {order.part_name || order.part?.part_name}
                </h4>

                {partNum && (
                  <span className="inventory-sku-chip">Part # {partNum}</span>
                )}

                <div className="hold-order-buyer">
                  <span>
                    Buyer: {order.buyer?.name || order.buyer_org_id}
                  </span>
                  {order.buyer?.industrial_zone && (
                    <span className="hold-order-zone">
                      {" "}
                      • {order.buyer.industrial_zone}
                    </span>
                  )}
                </div>

                <div className="hold-order-metrics">
                  <div className="inventory-metric-cell">
                    <span className="inventory-metric-label">Qty Needed</span>
                    <span className="inventory-metric-value">
                      {qty} unit{qty === 1 ? "" : "s"}
                    </span>
                  </div>
                  <div className="inventory-metric-cell">
                    <span className="inventory-metric-label">Est. Total</span>
                    <span className="inventory-metric-value price">
                      ₹{estTotal}
                    </span>
                  </div>
                </div>

                <div className="hold-order-footer">
                  <button
                    type="button"
                    className="submit-btn"
                    onClick={() => setBillingOrder(order)}
                  >
                    Approve & Generate Bill / Challan
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {/* Private Organization Inventory List (shows exact internal quantity ONLY to owning factory/dealer) */}
      <h3 className="section-title">{t.yourParkingSlots}</h3>
      {parts.length === 0 ? (
        <p>{t.noSlots}</p>
      ) : (
        <ul className="slot-list">
          {parts.map((part) => {
            const qtyNum = Number(part.quantity || 0);
            const stockTone =
              qtyNum <= 0 ? "empty" : qtyNum <= 5 ? "low" : "healthy";
            const stockLabel =
              qtyNum <= 0
                ? "Out of Stock"
                : qtyNum <= 5
                ? "Low Stock"
                : "In Stock";
            const cardImage =
              part.image_url || CATEGORY_FALLBACK_IMAGES[part.category];

            return (
              <li key={part.id} className="slot-item inventory-card">
                <div className="inventory-card-media">
                  {cardImage ? (
                    <img
                      src={cardImage}
                      alt={part.part_name}
                      className="inventory-card-image"
                      onError={(e) => {
                        e.target.style.display = "none";
                      }}
                    />
                  ) : (
                    <span className="slot-placeholder">
                      {part.category || "Industrial Spare Part"}
                    </span>
                  )}
                  <div className="inventory-card-overlay">
                    <span className="inventory-category-badge">
                      {part.category || "Spare Part"}
                    </span>
                    <span className={`inventory-stock-badge ${stockTone}`}>
                      {stockLabel}
                    </span>
                  </div>
                </div>

                <div className="inventory-card-body">
                  <h4 className="inventory-card-title">{part.part_name}</h4>
                  <span className="inventory-sku-chip">
                    Part # {part.part_number}
                  </span>

                  {Array.isArray(part.aliases) && part.aliases.length > 0 && (
                    <p className="inventory-aliases-text">
                      <strong>Aliases:</strong> {part.aliases.join(", ")}
                    </p>
                  )}

                  <div className="inventory-metrics-grid">
                    <div className="inventory-metric-cell">
                      <span className="inventory-metric-label">
                        Internal Stock
                      </span>
                      <span className={`inventory-metric-value ${stockTone}`}>
                        {qtyNum} units
                      </span>
                    </div>
                    <div className="inventory-metric-cell">
                      <span className="inventory-metric-label">
                        Unit Price
                      </span>
                      <span className="inventory-metric-value price">
                        ₹{part.unit_price}
                      </span>
                    </div>
                  </div>

                  <div className="inventory-card-actions">
                    <button
                      type="button"
                      onClick={() => openStockModal(part)}
                      className="stock-log-btn"
                    >
                      + Add Stock
                    </button>
                    <button
                      type="button"
                      onClick={() => handleEditClick(part)}
                      className="edit-btn"
                    >
                      {t.editBtn}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(part.id)}
                      className="delete-btn"
                    >
                      {t.deleteBtn}
                    </button>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {/* Incoming Stock Quick-Log Modal */}
      {stockModalPart && (
        <div className="modal">
          <form onSubmit={handleQuickAddStock} className="edit-form">
            <h4>Quick-Log Incoming Stock</h4>
            <p>
              <strong>{stockModalPart.part_name}</strong> ({stockModalPart.part_number})
            </p>
            <p>Current Internal Stock: {stockModalPart.quantity}</p>
            <input
              type="number"
              min="1"
              value={stockDelta}
              onChange={(e) => setStockDelta(e.target.value)}
              placeholder="Quantity Received"
              required
              autoFocus
              className="form-input"
            />
            <div style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem" }}>
              <button type="submit" className="submit-btn">
                + Add Stock
              </button>
              <button
                type="button"
                className="delete-btn"
                style={{ width: "100%" }}
                onClick={() => setStockModalPart(null)}
              >
                {t.cancelBtn}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Edit Spare Part Modal */}
      {editingPartId && (
        <div className="modal">
          <form onSubmit={handleEditSubmit} className="edit-form">
            <h4>{t.editSlotTitle}</h4>
            <input
              name="part_name"
              value={editForm.part_name}
              onChange={handleEditChange}
              placeholder="Part Name"
              required
              className="form-input"
            />
            <input
              name="part_number"
              value={editForm.part_number}
              onChange={handleEditChange}
              placeholder="Part Number"
              required
              className="form-input"
            />
            <select
              name="category"
              value={editForm.category}
              onChange={handleEditChange}
              aria-label="Edit Part Category"
              className="form-input"
            >
              {PART_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
            <input
              name="aliases"
              value={editForm.aliases}
              onChange={handleEditChange}
              placeholder="Aliases (comma-separated)"
              className="form-input"
            />
            <input
              name="quantity"
              type="number"
              min="0"
              value={editForm.quantity}
              onChange={handleEditChange}
              placeholder="Internal Stock Quantity"
              required
              className="form-input"
            />
            <input
              name="unit_price"
              type="number"
              min="0"
              step="0.01"
              value={editForm.unit_price}
              onChange={handleEditChange}
              placeholder="Unit Price (₹)"
              required
              className="form-input"
            />

            <div style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem" }}>
              <button type="submit" className="submit-btn">
                {t.saveBtn}
              </button>
              <button
                type="button"
                className="delete-btn"
                style={{ width: "100%" }}
                onClick={() => setEditingPartId(null)}
              >
                {t.cancelBtn}
              </button>
            </div>
          </form>
        </div>
      )}
      <BillsHistoryView bills={bills} />

      {/* Approve & Generate Bill / Challan Modal */}
      {billingOrder && (
        <BillingModal
          order={billingOrder}
          sellerOrg={activeOrg}
          availableQty={
            parts.find((p) => p.id === billingOrder.part_id)?.quantity
          }
          onClose={() => setBillingOrder(null)}
          onBillGenerated={async (bill, order) => {
            if (activeOrg?.id) {
              const [updatedInventory, updatedOrders, updatedBills] =
                await Promise.all([
                  listOrgInventory(activeOrg.id),
                  listHoldOrdersForOrg(activeOrg.id),
                  listBillsForOrg(activeOrg.id),
                ]);
              setParts(updatedInventory);
              setHoldOrders(
                updatedOrders.filter(
                  (o) =>
                    o.seller_org_id === activeOrg.id && o.status === "pending"
                )
              );
              setBills(
                updatedBills.filter((b) => b.seller_org_id === activeOrg.id)
              );
            }
            showStatus(
              `Generated ${bill.payment_mode.toUpperCase()} bill/challan for ${
                order.part_name || order.part?.part_name
              } (Qty billed: ${bill.qty_billed}). Stock updated!`,
              false
            );
          }}
        />
      )}
      <ChatWidget />
    </div>
  );
}
