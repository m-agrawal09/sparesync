import React, { useState, useEffect } from "react";
import Layout from "./Layout";
import { isSupabaseConfigured, supabase } from "../lib/supabaseClient";
import "../styles/Analysis.css";

export default function Analysis() {
  const [parts, setParts] = useState([]);
  const [urgentRequests, setUrgentRequests] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    async function loadAnalytics() {
      if (!isSupabaseConfigured || !supabase) {
        if (active) setLoading(false);
        return;
      }
      try {
        const [partsRes, reqRes] = await Promise.all([
          supabase.from("public_available_parts").select("*"),
          supabase.from("urgent_requests").select("*").order("created_at", { ascending: false }),
        ]);
        if (!active) return;
        setParts(partsRes.data || []);
        setUrgentRequests(reqRes.data || []);
      } catch (err) {
        console.error("Failed to load Nagpur/Vidarbha analytics:", err);
      } finally {
        if (active) setLoading(false);
      }
    }
    loadAnalytics();
    return () => {
      active = false;
    };
  }, []);

  const zonesMap = {};
  const categoryMap = {};
  const sellerSet = new Set();

  parts.forEach((p) => {
    const zone = p.industrial_zone || "Other Vidarbha Zone";
    if (!zonesMap[zone]) {
      zonesMap[zone] = { zone, partsCount: 0, sellers: new Set() };
    }
    zonesMap[zone].partsCount += 1;
    if (p.org_name) {
      zonesMap[zone].sellers.add(p.org_name);
      sellerSet.add(p.org_name);
    }

    const cat = p.category || "Uncategorized";
    if (!categoryMap[cat]) {
      categoryMap[cat] = { category: cat, availableCount: 0, urgentCount: 0 };
    }
    categoryMap[cat].availableCount += 1;
  });

  urgentRequests.forEach((r) => {
    const cat = r.category || "Uncategorized";
    if (!categoryMap[cat]) {
      categoryMap[cat] = { category: cat, availableCount: 0, urgentCount: 0 };
    }
    categoryMap[cat].urgentCount += 1;
  });

  const zoneStats = Object.values(zonesMap).sort((a, b) => b.partsCount - a.partsCount);
  const categoryStats = Object.values(categoryMap).sort((a, b) => b.availableCount - a.availableCount);
  const maxZoneParts = Math.max(1, ...zoneStats.map((z) => z.partsCount));
  const openUrgent = urgentRequests.filter((r) => r.status === "open");
  const lineDownCount = openUrgent.filter((r) => r.is_line_down).length;

  return (
    <Layout logoSrc="/SpareSync%20Industrial%20Inventory%20Logo.png">
      <div className="analysis-container" style={{ maxWidth: "1100px", margin: "0 auto", padding: "1.5rem" }}>
        <h2 className="analysis-title" style={{ marginBottom: "0.35rem" }}>
          Nagpur &amp; Vidarbha Industrial Zone Demand &amp; Inventory Analysis
        </h2>
        <p style={{ color: "#555", marginBottom: "1.5rem", fontSize: "0.95rem" }}>
          Live spare parts availability, industrial corridor distribution (Hingna MIDC, MIHAN SEZ, Butibori MIDC), and urgent demand signals.
        </p>

        {loading ? (
          <div style={{ padding: "2rem", textAlign: "center", color: "#555" }}>
            Loading live Nagpur &amp; Vidarbha analytics...
          </div>
        ) : (
          <>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "1rem", marginBottom: "1.75rem" }}>
              <div style={{ background: "#fff", border: "1px solid #e2e8f0", borderRadius: "10px", padding: "1rem" }}>
                <div style={{ fontSize: "0.85rem", color: "#64748b" }}>Available Parts (Vidarbha)</div>
                <div style={{ fontSize: "1.75rem", fontWeight: 700, color: "#0f172a" }}>{parts.length}</div>
              </div>
              <div style={{ background: "#fff", border: "1px solid #e2e8f0", borderRadius: "10px", padding: "1rem" }}>
                <div style={{ fontSize: "0.85rem", color: "#64748b" }}>Active Suppliers &amp; Plants</div>
                <div style={{ fontSize: "1.75rem", fontWeight: 700, color: "#0f172a" }}>{sellerSet.size}</div>
              </div>
              <div style={{ background: "#fff", border: "1px solid #e2e8f0", borderRadius: "10px", padding: "1rem" }}>
                <div style={{ fontSize: "0.85rem", color: "#64748b" }}>Open Urgent Requests</div>
                <div style={{ fontSize: "1.75rem", fontWeight: 700, color: "#ea580c" }}>{openUrgent.length}</div>
              </div>
              <div style={{ background: "#fff", border: "1px solid #e2e8f0", borderRadius: "10px", padding: "1rem" }}>
                <div style={{ fontSize: "0.85rem", color: "#64748b" }}>Line-Down Critical Alerts</div>
                <div style={{ fontSize: "1.75rem", fontWeight: 700, color: "#dc2626" }}>{lineDownCount}</div>
              </div>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))", gap: "1.25rem" }}>
              <div style={{ background: "#fff", border: "1px solid #e2e8f0", borderRadius: "10px", padding: "1.25rem" }}>
                <h3 style={{ marginTop: 0, marginBottom: "1rem", fontSize: "1.1rem" }}>Industrial Zone Supply (Nagpur / Vidarbha)</h3>
                {zoneStats.map((z) => (
                  <div key={z.zone} style={{ marginBottom: "0.9rem" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.9rem", marginBottom: "0.25rem" }}>
                      <strong>{z.zone}</strong>
                      <span>{z.partsCount} parts · {z.sellers.size} orgs</span>
                    </div>
                    <div style={{ height: "8px", background: "#f1f5f9", borderRadius: "999px", overflow: "hidden" }}>
                      <div style={{ width: `${Math.round((z.partsCount / maxZoneParts) * 100)}%`, height: "100%", background: "#2563eb", borderRadius: "999px" }} />
                    </div>
                  </div>
                ))}
              </div>

              <div style={{ background: "#fff", border: "1px solid #e2e8f0", borderRadius: "10px", padding: "1.25rem" }}>
                <h3 style={{ marginTop: 0, marginBottom: "1rem", fontSize: "1.1rem" }}>Category Availability vs. Urgent Demand</h3>
                {categoryStats.map((c) => (
                  <div key={c.category} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "0.55rem 0", borderBottom: "1px solid #f1f5f9", fontSize: "0.9rem" }}>
                    <strong>{c.category}</strong>
                    <div style={{ display: "flex", gap: "0.6rem" }}>
                      <span style={{ background: "#dcfce7", color: "#166534", padding: "0.15rem 0.5rem", borderRadius: "999px", fontSize: "0.8rem" }}>{c.availableCount} in stock</span>
                      {c.urgentCount > 0 && (
                        <span style={{ background: "#ffedd5", color: "#9a3412", padding: "0.15rem 0.5rem", borderRadius: "999px", fontSize: "0.8rem" }}>{c.urgentCount} urgent</span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </>
        )}
      </div>
    </Layout>
  );
}
