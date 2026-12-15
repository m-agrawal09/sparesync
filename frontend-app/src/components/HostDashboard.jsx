import React, { useState, useEffect, useRef, useMemo } from "react";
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
import {
  buildUniquePartImageMap,
  resolvePartImage,
} from "../utils/partImageResolver";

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

function formatINR(amount) {
  const num = Number(amount ?? 0);
  return Number.isFinite(num) ? num.toLocaleString("en-IN") : "0";
}

export default function HostDashboard({ userName }) {
  const { language } = useLanguage();
  const t = texts[language] || texts.en;
  const csvInputRef = useRef(null);
  const imageInputRef = useRef(null);

  const [activeOrg, setActiveOrg] = useState(null);
  const [parts, setParts] = useState([]);
  const [formData, setFormData] = useState(INITIAL_PART_FORM);
  const [location, setLocation] = useState(null);
  const [message, setMessage] = useState("");
  const [isErrorMessage, setIsErrorMessage] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [importingCsv, setImportingCsv] = useState(false);
  const [uploadError, setUploadError] = useState("");

  const [showAddDrawer, setShowAddDrawer] = useState(false);
  const [showStoreSettings, setShowStoreSettings] = useState(false);
  const [isDraggingImages, setIsDraggingImages] = useState(false);

  const [inventorySearch, setInventorySearch] = useState("");
  const [inventoryFilter, setInventoryFilter] = useState("all");
  const [openMenuPartId, setOpenMenuPartId] = useState(null);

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

  useEffect(() => {
    if (!openMenuPartId) return;
    const closeMenus = (e) => {
      if (!e.target.closest(".overflow-menu-wrap")) {
        setOpenMenuPartId(null);
      }
    };
    document.addEventListener("mousedown", closeMenus);
    return () => document.removeEventListener("mousedown", closeMenus);
  }, [openMenuPartId]);

  const filteredParts = useMemo(() => {
    const q = inventorySearch.trim().toLowerCase();
    return parts.filter((part) => {
      const qtyNum = Number(part.quantity || 0);
      if (inventoryFilter === "in_stock" && qtyNum <= 0) return false;
      if (inventoryFilter === "out_of_stock" && qtyNum > 0) return false;
      if (!q) return true;
      const haystack = [
        part.part_name,
        part.part_number,
        part.category,
        ...(Array.isArray(part.aliases) ? part.aliases : []),
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [parts, inventorySearch, inventoryFilter]);

  const inStockCount = useMemo(
    () => parts.filter((p) => Number(p.quantity || 0) > 0).length,
    [parts]
  );
  const outOfStockCount = parts.length - inStockCount;

  const uniquePartImages = useMemo(
    () => buildUniquePartImageMap(filteredParts),
    [filteredParts]
  );

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const uploadPartImageFile = async (file) => {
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

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    await uploadPartImageFile(file);
  };

  const handleImageDrop = async (e) => {
    e.preventDefault();
    setIsDraggingImages(false);
    const file = e.dataTransfer?.files?.[0];
    await uploadPartImageFile(file);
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
    const file = e.target.files?.[0];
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
      setShowAddDrawer(false);
      setShowStoreSettings(false);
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
        `Imported ${inserted.length} spare part${
          inserted.length === 1 ? "" : "s"
        } from CSV.`,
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
    setOpenMenuPartId(null);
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
    setOpenMenuPartId(null);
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
    setOpenMenuPartId(null);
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
      <div className="supplier-shell">
        {/* 1. Action-First Supplier Header Bar */}
        <header className="supplier-header-bar">
          <div className="supplier-title-group">
            <h2>{t.hostDashboard}</h2>
            <p className="supplier-subtitle">
              <span>
                {t.welcome}, {userName}
              </span>
              {activeOrg?.name && (
                <span className="supplier-org-pill">
                  {activeOrg.name} - {activeOrg.industrial_zone}
                </span>
              )}
            </p>
          </div>

          <div className="supplier-header-actions">
            <input
              ref={csvInputRef}
              id="supplier-csv-input"
              name="supplierCsv"
              type="file"
              accept=".csv,text/csv"
              onChange={handleCsvImport}
              style={{ display: "none" }}
              aria-label="Import Spare Parts CSV"
            />
            <button
              type="button"
              className="btn-supplier-primary"
              onClick={() => setShowAddDrawer(true)}
            >
              + Add Spare Part
            </button>
            <button
              type="button"
              className="btn-supplier-outline"
              disabled={importingCsv}
              onClick={() => csvInputRef.current?.click()}
            >
              {importingCsv ? "Importing CSV..." : "Import CSV"}
            </button>
          </div>
        </header>

        {message && (
          <p className={isErrorMessage ? t.errorTextClass : t.successTextClass}>
            {message}
          </p>
        )}

        {/* 2. Live Incoming Urgent / Line Down Requests */}
        <UrgentRequestsFeed activeOrg={activeOrg} />

        {/* 3. Pending Hold Orders (2-Column Operational Grid) */}
        <section>
          <div
            className="supplier-section-header"
            style={{ marginBottom: "1rem" }}
          >
            <h3 className="section-title">Pending Hold Orders (Bill & Challan)</h3>
            <span className="section-count-badge">
              {holdOrders.length} pending
            </span>
          </div>

          {holdOrders.length === 0 ? (
            <p className="hold-empty-card">
              No pending hold orders awaiting approval right now.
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
                      <span className="inventory-sku-chip">
                        Part #: {partNum}
                      </span>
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
                          ₹{formatINR(estTotal)}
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
        </section>

        {/* 4. Your Spare Parts Inventory (Search + Filter Chips + 3-Col Grid + Overflow Menu) */}
        <section>
          <div
            className="supplier-section-header"
            style={{ marginBottom: "1rem" }}
          >
            <h3 className="section-title">{t.yourParkingSlots}</h3>
            <span className="section-count-badge">
              {filteredParts.length} of {parts.length} parts
            </span>
          </div>

          <div
            className="inventory-toolbar"
            style={{ marginBottom: "1rem" }}
          >
            <input
              id="supplier-inventory-search"
              name="inventorySearch"
              type="search"
              value={inventorySearch}
              onChange={(e) => setInventorySearch(e.target.value)}
              placeholder="Search your inventory by part name, SKU, category, or alias..."
              aria-label="Search inventory"
              className="inventory-search-input"
            />
            <div className="inventory-filter-chips">
              <button
                type="button"
                className={`inv-filter-chip ${
                  inventoryFilter === "all" ? "active" : ""
                }`}
                onClick={() => setInventoryFilter("all")}
              >
                All ({parts.length})
              </button>
              <button
                type="button"
                className={`inv-filter-chip ${
                  inventoryFilter === "in_stock" ? "active" : ""
                }`}
                onClick={() => setInventoryFilter("in_stock")}
              >
                In Stock ({inStockCount})
              </button>
              <button
                type="button"
                className={`inv-filter-chip ${
                  inventoryFilter === "out_of_stock" ? "active" : ""
                }`}
                onClick={() => setInventoryFilter("out_of_stock")}
              >
                Out of Stock ({outOfStockCount})
              </button>
            </div>
          </div>

          {filteredParts.length === 0 ? (
            <p className="hold-empty-card">{t.noSlots}</p>
          ) : (
            <ul className="slot-list">
              {filteredParts.map((part, index) => {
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
                  uniquePartImages.get(part.id || part._id || `idx-${index}`) ||
                  resolvePartImage(part);

                return (
                  <li
                    key={part.id}
                    className={`slot-item inventory-card ${
                      qtyNum <= 0 ? "is-empty" : ""
                    }`}
                  >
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
                      <span className={`inventory-stock-badge ${stockTone}`}>
                        {stockLabel}
                      </span>
                    </div>

                    <div className="inventory-card-body">
                      <h4 className="inventory-card-title">{part.part_name}</h4>
                      <div className="inventory-sku-row">
                        <span className="inventory-sku-chip">
                          Part #: {part.part_number}
                        </span>
                        <span>•</span>
                        <span>{part.category || "Spare Part"}</span>
                      </div>

                      {Array.isArray(part.aliases) &&
                        part.aliases.length > 0 && (
                          <p className="inventory-aliases-text">
                            Aliases: {part.aliases.join(", ")}
                          </p>
                        )}

                      <div className="inventory-metrics-grid">
                        <div className="inventory-metric-cell">
                          <span className="inventory-metric-label">
                            Internal Stock
                          </span>
                          <span
                            className={`inventory-metric-value ${stockTone}`}
                          >
                            {qtyNum} units
                          </span>
                        </div>
                        <div className="inventory-metric-cell">
                          <span className="inventory-metric-label">
                            Unit Price
                          </span>
                          <span className="inventory-metric-value price">
                            ₹{formatINR(part.unit_price)}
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
                          className="inv-ghost-btn"
                        >
                          {t.editBtn}
                        </button>
                        <div className="overflow-menu-wrap">
                          <button
                            type="button"
                            className="overflow-trigger-btn"
                            aria-label={`More actions for ${part.part_name}`}
                            aria-expanded={openMenuPartId === part.id}
                            onClick={() =>
                              setOpenMenuPartId((prev) =>
                                prev === part.id ? null : part.id
                              )
                            }
                          >
                            •••
                          </button>
                          {openMenuPartId === part.id && (
                            <div className="overflow-menu-popover">
                              <button
                                type="button"
                                className="overflow-delete-btn"
                                onClick={() => handleDelete(part.id)}
                              >
                                {t.deleteBtn}
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        {/* 5. Generated Digital Bills & Challans */}
        <BillsHistoryView bills={bills} pendingCount={holdOrders.length} />
      </div>

      {/* Add Spare Part 2-Column Modal / Drawer */}
      {showAddDrawer && (
        <div
          className="modal"
          role="dialog"
          aria-modal="true"
          aria-label="Add Spare Part"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowAddDrawer(false);
          }}
        >
          <form onSubmit={handleAddPart} className="edit-form add-part-drawer">
            <div className="drawer-header-row">
              <h4>{t.addSlot}</h4>
              <button
                type="button"
                className="drawer-close-btn"
                aria-label="Close modal"
                onClick={() => setShowAddDrawer(false)}
              >
                &times;
              </button>
            </div>

            <div className="drawer-form-grid">
              <label className="drawer-field-label" htmlFor="add-part-name">
                Part Name
                <input
                  id="add-part-name"
                  type="text"
                  name="part_name"
                  value={formData.part_name}
                  onChange={handleChange}
                  placeholder="e.g., SKF Deep Groove Bearing 6205-2RS"
                  required
                  className="form-input"
                />
              </label>

              <label className="drawer-field-label" htmlFor="add-part-number">
                Part / Model Number
                <input
                  id="add-part-number"
                  type="text"
                  name="part_number"
                  value={formData.part_number}
                  onChange={handleChange}
                  placeholder="e.g., SKF-6205-2RS1"
                  required
                  className="form-input"
                />
              </label>

              <label className="drawer-field-label" htmlFor="add-part-category">
                Category
                <select
                  id="add-part-category"
                  name="category"
                  value={formData.category}
                  onChange={handleChange}
                  className="form-input"
                >
                  {PART_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </label>

              <label className="drawer-field-label" htmlFor="add-part-aliases">
                Aliases (comma-separated)
                <input
                  id="add-part-aliases"
                  type="text"
                  name="aliases"
                  value={formData.aliases}
                  onChange={handleChange}
                  placeholder="e.g., 6205 bearing, sealed bearing"
                  className="form-input"
                />
              </label>

              <label className="drawer-field-label" htmlFor="add-part-qty">
                Internal Stock Quantity
                <input
                  id="add-part-qty"
                  type="number"
                  name="quantity"
                  min="0"
                  value={formData.quantity}
                  onChange={handleChange}
                  placeholder="e.g., 25"
                  required
                  className="form-input"
                />
              </label>

              <label className="drawer-field-label" htmlFor="add-part-price">
                Unit Price (₹)
                <input
                  id="add-part-price"
                  type="number"
                  name="unit_price"
                  min="0"
                  step="0.01"
                  value={formData.unit_price}
                  onChange={handleChange}
                  placeholder="e.g., 460"
                  required
                  className="form-input"
                />
              </label>
            </div>

            {/* Store-Level Defaults Badge + Collapsible Override */}
            <div className="store-defaults-banner">
              <span>
                <strong>Store Defaults:</strong> Location:{" "}
                {activeOrg?.industrial_zone || "Hingna MIDC"} • Default UPI QR{" "}
                {formData.qrCode ? "updated" : "linked"}
                {location?.coordinates
                  ? ` (${location.coordinates[1].toFixed(
                      4
                    )}, ${location.coordinates[0].toFixed(4)})`
                  : ""}
              </span>
              <button
                type="button"
                className="store-settings-toggle"
                onClick={() => setShowStoreSettings((prev) => !prev)}
              >
                {showStoreSettings
                  ? "Hide Store Settings"
                  : "Change in Store Settings"}
              </button>
            </div>

            {showStoreSettings && (
              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: "0.65rem",
                }}
              >
                <span className="drawer-field-label">{t.selectLocation}</span>
                <LocationPicker onLocationChange={setLocation} />
                <label className="drawer-field-label" htmlFor="store-qr-input">
                  {t.uploadQRCode}
                  <input
                    id="store-qr-input"
                    type="file"
                    accept="image/*"
                    onChange={handleQRCodeUpload}
                  />
                </label>
                {formData.qrCode && (
                  <div className="uploaded-qrcode">
                    <img
                      src={`${API_BASE_URL}/api/upload/${formData.qrCode}`}
                      alt="QR Code"
                      className="qr-preview"
                    />
                    <button
                      type="button"
                      className="inv-ghost-btn"
                      onClick={() => setFormData({ ...formData, qrCode: "" })}
                    >
                      Remove QR
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* Drag-and-Drop Part Image Dropzone */}
            <div>
              <span
                className="drawer-field-label"
                style={{ marginBottom: "0.3rem" }}
              >
                {t.uploadImages}
              </span>
              <div
                role="button"
                tabIndex={0}
                className={`image-dropzone ${
                  isDraggingImages ? "dragging" : ""
                }`}
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDraggingImages(true);
                }}
                onDragLeave={() => setIsDraggingImages(false)}
                onDrop={handleImageDrop}
                onClick={() => imageInputRef.current?.click()}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    imageInputRef.current?.click();
                  }
                }}
              >
                <strong>Drag & drop part image here</strong>
                <span>or click to browse image files</span>
                <input
                  ref={imageInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleFileChange}
                  style={{ display: "none" }}
                />
              </div>

              {formData.images.length > 0 && (
                <div className="uploaded-images">
                  {formData.images.map((fileId, idx) => (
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
              )}
            </div>

            {uploading && <p>{t.uploadingFile}</p>}
            {uploadError && <p className={t.errorTextClass}>{uploadError}</p>}

            <div style={{ display: "flex", flexWrap: "wrap", gap: "0.65rem" }}>
              <button
                type="submit"
                className="btn-supplier-primary"
                style={{ flex: "1 1 10rem" }}
              >
                {t.addSlotBtn}
              </button>
              <button
                type="button"
                className="btn-supplier-outline"
                style={{ flex: "0 1 7rem" }}
                onClick={() => setShowAddDrawer(false)}
              >
                {t.cancelBtn}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Incoming Stock Quick-Log Modal */}
      {stockModalPart && (
        <div
          className="modal"
          role="dialog"
          aria-modal="true"
          onClick={(e) => {
            if (e.target === e.currentTarget) setStockModalPart(null);
          }}
        >
          <form onSubmit={handleQuickAddStock} className="edit-form">
            <div className="drawer-header-row">
              <h4>Quick-Log Incoming Stock</h4>
              <button
                type="button"
                className="drawer-close-btn"
                aria-label="Close modal"
                onClick={() => setStockModalPart(null)}
              >
                &times;
              </button>
            </div>
            <p style={{ margin: 0 }}>
              <strong>{stockModalPart.part_name}</strong> (
              {stockModalPart.part_number})
            </p>
            <p style={{ margin: 0, color: "var(--text-light)" }}>
              Current Internal Stock: <strong>{stockModalPart.quantity}</strong>
            </p>
            <label className="drawer-field-label" htmlFor="quick-stock-delta">
              Quantity Received
              <input
                id="quick-stock-delta"
                type="number"
                min="1"
                value={stockDelta}
                onChange={(e) => setStockDelta(e.target.value)}
                required
                autoFocus
                className="form-input"
              />
            </label>
            <div style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem" }}>
              <button
                type="submit"
                className="btn-supplier-primary"
                style={{ flex: "1 1 8rem" }}
              >
                + Add Stock
              </button>
              <button
                type="button"
                className="btn-supplier-outline"
                onClick={() => setStockModalPart(null)}
              >
                {t.cancelBtn}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Edit Spare Part Modal (2-Column Grid) */}
      {editingPartId && (
        <div
          className="modal"
          role="dialog"
          aria-modal="true"
          onClick={(e) => {
            if (e.target === e.currentTarget) setEditingPartId(null);
          }}
        >
          <form onSubmit={handleEditSubmit} className="edit-form add-part-drawer">
            <div className="drawer-header-row">
              <h4>{t.editSlotTitle}</h4>
              <button
                type="button"
                className="drawer-close-btn"
                aria-label="Close modal"
                onClick={() => setEditingPartId(null)}
              >
                &times;
              </button>
            </div>

            <div className="drawer-form-grid">
              <label className="drawer-field-label">
                Part Name
                <input
                  name="part_name"
                  value={editForm.part_name}
                  onChange={handleEditChange}
                  required
                  className="form-input"
                />
              </label>
              <label className="drawer-field-label">
                Part / Model Number
                <input
                  name="part_number"
                  value={editForm.part_number}
                  onChange={handleEditChange}
                  required
                  className="form-input"
                />
              </label>
              <label className="drawer-field-label">
                Category
                <select
                  name="category"
                  value={editForm.category}
                  onChange={handleEditChange}
                  className="form-input"
                >
                  {PART_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </label>
              <label className="drawer-field-label">
                Aliases (comma-separated)
                <input
                  name="aliases"
                  value={editForm.aliases}
                  onChange={handleEditChange}
                  className="form-input"
                />
              </label>
              <label className="drawer-field-label">
                Internal Stock Quantity
                <input
                  name="quantity"
                  type="number"
                  min="0"
                  value={editForm.quantity}
                  onChange={handleEditChange}
                  required
                  className="form-input"
                />
              </label>
              <label className="drawer-field-label">
                Unit Price (₹)
                <input
                  name="unit_price"
                  type="number"
                  min="0"
                  step="0.01"
                  value={editForm.unit_price}
                  onChange={handleEditChange}
                  required
                  className="form-input"
                />
              </label>
            </div>

            <div style={{ display: "flex", flexWrap: "wrap", gap: "0.65rem" }}>
              <button
                type="submit"
                className="btn-supplier-primary"
                style={{ flex: "1 1 8rem" }}
              >
                {t.saveBtn}
              </button>
              <button
                type="button"
                className="btn-supplier-outline"
                onClick={() => setEditingPartId(null)}
              >
                {t.cancelBtn}
              </button>
            </div>
          </form>
        </div>
      )}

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
