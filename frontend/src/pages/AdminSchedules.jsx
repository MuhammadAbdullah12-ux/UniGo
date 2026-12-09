/**
 * Transport Administration: Fleet Schedules & Friday Departure Protocols Screen.
 * Route: /admin/schedules
 * Features:
 *   - Comprehensive visual timetables for regular weekdays, Friday early departures, and exam shifts.
 *   - Bus Terminal Bay allocation table (Bay 1 through 15) across all campus routes.
 *   - Operational guidelines and transport emergency dispatch hotline.
 *   - Wrapped in the unified role-aware Layout component.
 */

import React, { useState, useEffect } from "react";
import {
  Clock,
  Bus,
  Calendar,
  AlertCircle,
  MapPin,
  CheckCircle,
  Phone,
  ShieldCheck,
  RefreshCw,
  Info,
} from "lucide-react";
import Layout from "../components/Layout";
import API from "../api/client";

export const AdminSchedules = () => {
  const [routes, setRoutes] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchRoutes = async () => {
    try {
      setLoading(true);
      const res = await API.get("/routes");
      setRoutes(res.data || []);
    } catch (err) {
      console.error("Failed to load schedules:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRoutes();
  }, []);

  return (
    <Layout>
      <div style={{ maxWidth: "1280px", margin: "0 auto", padding: "1.5rem" }}>
        {/* =====================================================================
            1. Header Section
        ===================================================================== */}
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            alignItems: "flex-start",
            justifyContent: "space-between",
            gap: "1rem",
            marginBottom: "1.75rem",
          }}
        >
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: "0.625rem" }}>
              <div
                style={{
                  backgroundColor: "#ffedd5",
                  color: "#ea580c",
                  padding: "0.55rem",
                  borderRadius: "0.75rem",
                  border: "1px solid #fed7aa",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  flexShrink: 0,
                  boxShadow: "0 1px 3px rgba(234, 88, 12, 0.08)",
                }}
              >
                <Clock size={22} />
              </div>
              <div>
                <h1 style={{ margin: 0, fontSize: "1.5rem", fontWeight: "700", color: "#1c1917", letterSpacing: "-0.01em", lineHeight: "1.25" }}>
                  Campus Fleet Schedules & Friday Protocols
                </h1>
              </div>
            </div>
          </div>

          <button
            onClick={fetchRoutes}
            disabled={loading}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "0.375rem",
              padding: "0.5rem 0.875rem",
              backgroundColor: "#ffffff",
              border: "1px solid #ebe5dc",
              borderRadius: "0.5rem",
              fontSize: "0.8125rem",
              fontWeight: "600",
              color: "#57534e",
              cursor: "pointer",
              transition: "all 0.15s ease",
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.backgroundColor = "#faf7f2";
              e.currentTarget.style.borderColor = "#ded7cb";
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.backgroundColor = "#ffffff";
              e.currentTarget.style.borderColor = "#ebe5dc";
            }}
          >
            <RefreshCw size={14} className={loading ? "spin" : ""} />
            <span>Refresh Schedules</span>
          </button>
        </div>

        {/* =====================================================================
            2. Three Timetable Mode Cards
        ===================================================================== */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))",
            gap: "1.25rem",
            marginBottom: "1.75rem",
          }}
        >
          {/* Card 1: Regular Weekdays */}
          <div
            style={{
              backgroundColor: "#ffffff",
              borderRadius: "0.875rem",
              padding: "1.25rem 1.5rem",
              border: "1px solid #ebe5dc",
              boxShadow: "0 2px 8px rgba(120, 80, 40, 0.03)",
              display: "flex",
              flexDirection: "column",
              justifyContent: "space-between",
            }}
          >
            <div>
              <div style={{ display: "flex", alignItems: "center", gap: "0.625rem", marginBottom: "0.875rem" }}>
                <div
                  style={{
                    backgroundColor: "#ffedd5",
                    color: "#ea580c",
                    padding: "0.45rem",
                    borderRadius: "0.625rem",
                    border: "1px solid #fed7aa",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    flexShrink: 0,
                  }}
                >
                  <Calendar size={18} />
                </div>
                <div>
                  <h3 style={{ margin: 0, fontSize: "1.0625rem", fontWeight: "700", color: "#1c1917", lineHeight: "1.3" }}>
                    Regular Weekday Commute
                  </h3>
                  <span style={{ fontSize: "0.75rem", color: "#78716c" }}>Monday to Thursday</span>
                </div>
              </div>

              <div style={{ display: "flex", flexDirection: "column", gap: "0.625rem", marginTop: "1rem" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: "0.8125rem", borderBottom: "1px solid #f5f0e8", paddingBottom: "0.5rem" }}>
                  <span style={{ color: "#78716c", fontWeight: "500" }}>Morning Campus Arrival:</span>
                  <strong style={{ color: "#1c1917", fontWeight: "700" }}>8:25 AM</strong>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: "0.8125rem", borderBottom: "1px solid #f5f0e8", paddingBottom: "0.5rem" }}>
                  <span style={{ color: "#78716c", fontWeight: "500" }}>Evening Departure:</span>
                  <strong style={{ color: "#c2410c", fontWeight: "700", fontSize: "0.9375rem" }}>4:50 PM Sharp</strong>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: "0.8125rem" }}>
                  <span style={{ color: "#78716c", fontWeight: "500" }}>Departure Point:</span>
                  <strong style={{ color: "#1c1917", fontWeight: "700" }}>Main Transport Terminal</strong>
                </div>
              </div>
            </div>
          </div>

          {/* Card 2: Friday Special Protocol (Now White Background, Black Text, Peach Badge, Orange Time) */}
          <div
            style={{
              backgroundColor: "#ffffff",
              borderRadius: "0.875rem",
              padding: "1.25rem 1.5rem",
              border: "1px solid #ebe5dc",
              boxShadow: "0 2px 8px rgba(120, 80, 40, 0.03)",
              display: "flex",
              flexDirection: "column",
              justifyContent: "space-between",
            }}
          >
            <div>
              <div style={{ display: "flex", alignItems: "center", gap: "0.625rem", marginBottom: "0.875rem" }}>
                <div
                  style={{
                    backgroundColor: "#ffedd5",
                    color: "#ea580c",
                    padding: "0.45rem",
                    borderRadius: "0.625rem",
                    border: "1px solid #fed7aa",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    flexShrink: 0,
                  }}
                >
                  <Clock size={18} />
                </div>
                <div>
                  <h3 style={{ margin: 0, fontSize: "1.0625rem", fontWeight: "700", color: "#1c1917", lineHeight: "1.3" }}>
                    Friday Early Departure Protocol
                  </h3>
                  <span style={{ fontSize: "0.75rem", color: "#78716c" }}>Jumu'ah Prayer & Weekend Travel</span>
                </div>
              </div>

              <div style={{ display: "flex", flexDirection: "column", gap: "0.625rem", marginTop: "1rem" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: "0.8125rem", borderBottom: "1px solid #f5f0e8", paddingBottom: "0.5rem" }}>
                  <span style={{ color: "#78716c", fontWeight: "500" }}>Morning Campus Arrival:</span>
                  <strong style={{ color: "#1c1917", fontWeight: "700" }}>8:25 AM</strong>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: "0.8125rem", borderBottom: "1px solid #f5f0e8", paddingBottom: "0.5rem" }}>
                  <span style={{ color: "#78716c", fontWeight: "500" }}>Early Friday Departure:</span>
                  <strong style={{ color: "#c2410c", fontWeight: "700", fontSize: "0.9375rem" }}>2:00 PM Sharp</strong>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: "0.8125rem" }}>
                  <span style={{ color: "#78716c", fontWeight: "500" }}>Hostelite Commute:</span>
                  <strong style={{ color: "#1c1917", fontWeight: "700" }}>Weekend Express Buses Active</strong>
                </div>
              </div>
            </div>
          </div>

          {/* Card 3: Exam Schedules (Consistent White, Black Text, Peach Badge, Orange Time) */}
          <div
            style={{
              backgroundColor: "#ffffff",
              borderRadius: "0.875rem",
              padding: "1.25rem 1.5rem",
              border: "1px solid #ebe5dc",
              boxShadow: "0 2px 8px rgba(120, 80, 40, 0.03)",
              display: "flex",
              flexDirection: "column",
              justifyContent: "space-between",
            }}
          >
            <div>
              <div style={{ display: "flex", alignItems: "center", gap: "0.625rem", marginBottom: "0.875rem" }}>
                <div
                  style={{
                    backgroundColor: "#ffedd5",
                    color: "#ea580c",
                    padding: "0.45rem",
                    borderRadius: "0.625rem",
                    border: "1px solid #fed7aa",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    flexShrink: 0,
                  }}
                >
                  <AlertCircle size={18} />
                </div>
                <div>
                  <h3 style={{ margin: 0, fontSize: "1.0625rem", fontWeight: "700", color: "#1c1917", lineHeight: "1.3" }}>
                    Examination Shift Departures
                  </h3>
                  <span style={{ fontSize: "0.75rem", color: "#78716c" }}>Midterm & Final Exam Weeks</span>
                </div>
              </div>

              <div style={{ display: "flex", flexDirection: "column", gap: "0.625rem", marginTop: "1rem" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: "0.8125rem", borderBottom: "1px solid #f5f0e8", paddingBottom: "0.5rem" }}>
                  <span style={{ color: "#78716c", fontWeight: "500" }}>Shift 1 Departure:</span>
                  <strong style={{ color: "#1c1917", fontWeight: "700" }}>2:00 PM <span style={{ color: "#78716c", fontWeight: "500", fontSize: "0.75rem" }}>(Post-Exam)</span></strong>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: "0.8125rem", borderBottom: "1px solid #f5f0e8", paddingBottom: "0.5rem" }}>
                  <span style={{ color: "#78716c", fontWeight: "500" }}>Shift 2 Departure:</span>
                  <strong style={{ color: "#c2410c", fontWeight: "700", fontSize: "0.9375rem" }}>5:00 PM <span style={{ color: "#78716c", fontWeight: "500", fontSize: "0.75rem" }}>(Post-Exam)</span></strong>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: "0.8125rem" }}>
                  <span style={{ color: "#78716c", fontWeight: "500" }}>Exam Advisory:</span>
                  <strong style={{ color: "#1c1917", fontWeight: "700" }}>Check date sheet schedule</strong>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* =====================================================================
            3. Bus Terminal Bay Allocation Table
        ===================================================================== */}
        <div
          style={{
            backgroundColor: "#ffffff",
            borderRadius: "0.875rem",
            border: "1px solid #ebe5dc",
            boxShadow: "0 2px 8px rgba(120, 80, 40, 0.03)",
            overflow: "hidden",
            marginBottom: "1.5rem",
          }}
        >
          <div style={{ padding: "1.25rem 1.5rem", borderBottom: "1px solid #ebe5dc", backgroundColor: "#faf8f5" }}>
            <h3 style={{ margin: "0 0 0.2rem 0", fontSize: "1.0625rem", fontWeight: "700", color: "#1c1917" }}>
              Bus Terminal Bay Assignments & Operational Timetable
            </h3>
          </div>

          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", textAlign: "left", fontSize: "0.8125rem" }}>
              <thead>
                <tr
                  style={{
                    backgroundColor: "#faf8f5",
                    borderBottom: "1px solid #ebe5dc",
                    color: "#78716c",
                    fontSize: "0.75rem",
                    fontWeight: "600",
                    textTransform: "uppercase",
                    letterSpacing: "0.04em",
                  }}
                >
                  <th style={{ padding: "0.75rem 1.25rem" }}>Assigned Terminal Bay</th>
                  <th style={{ padding: "0.75rem 1rem" }}>Route & Destination</th>
                  <th style={{ padding: "0.75rem 1rem" }}>Regular Departure</th>
                  <th style={{ padding: "0.75rem 1rem" }}>Friday Departure</th>
                  <th style={{ padding: "0.75rem 1rem" }}>Bus Capacity</th>
                  <th style={{ padding: "0.75rem 1.25rem" }}>Fleet Status</th>
                </tr>
              </thead>
              <tbody>
                {routes.map((route, idx) => {
                  const bayNumber = `Bay ${idx + 1}`;

                  return (
                    <tr
                      key={route.id}
                      style={{
                        borderBottom: "1px solid #f5f0e8",
                        transition: "background 0.15s ease",
                      }}
                      onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = "#faf8f5")}
                      onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = "transparent")}
                    >
                      {/* Terminal Bay */}
                      <td style={{ padding: "0.875rem 1.25rem" }}>
                        <span
                          style={{
                            display: "inline-flex",
                            alignItems: "center",
                            gap: "0.3rem",
                            padding: "0.25rem 0.65rem",
                            borderRadius: "0.5rem",
                            fontSize: "0.75rem",
                            fontWeight: "700",
                            backgroundColor: "#ffedd5",
                            color: "#c2410c",
                            border: "1px solid #fed7aa",
                          }}
                        >
                          <MapPin size={12} />
                          {bayNumber}
                        </span>
                      </td>

                      {/* Route Name */}
                      <td style={{ padding: "0.875rem 1rem" }}>
                        <div style={{ fontWeight: "700", color: "#1c1917" }}>{route.name}</div>
                        <div style={{ fontSize: "0.75rem", color: "#78716c" }}>
                          Arrival: 8:25 AM at Campus
                        </div>
                      </td>

                      {/* Regular Departure */}
                      <td style={{ padding: "0.875rem 1rem", fontWeight: "700", color: "#c2410c" }}>
                        4:50 PM
                      </td>

                      {/* Friday Departure */}
                      <td style={{ padding: "0.875rem 1rem", fontWeight: "700", color: "#15803d" }}>
                        2:00 PM
                      </td>

                      {/* Capacity */}
                      <td style={{ padding: "0.875rem 1rem", fontSize: "0.8125rem", color: "#57534e" }}>
                        {route.seats_total || 55} Seater
                      </td>

                      {/* Status */}
                      <td style={{ padding: "0.875rem 1.25rem" }}>
                        <span
                          style={{
                            display: "inline-flex",
                            alignItems: "center",
                            gap: "0.35rem",
                            padding: "0.2rem 0.55rem",
                            borderRadius: "9999px",
                            fontSize: "0.75rem",
                            fontWeight: "600",
                            backgroundColor: route.is_active ? "#f0fdf4" : "#faf8f5",
                            color: route.is_active ? "#15803d" : "#78716c",
                            border: `1px solid ${route.is_active ? "#bbf7d0" : "#ebe5dc"}`,
                          }}
                        >
                          <span
                            style={{
                              width: "6px",
                              height: "6px",
                              borderRadius: "50%",
                              backgroundColor: route.is_active ? "#10b981" : "#a8a29e",
                            }}
                          />
                          {route.is_active ? "Operational" : "Inactive"}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* =====================================================================
            4. Emergency Dispatch Hotline Box
        ===================================================================== */}
        <div
          style={{
            backgroundColor: "#ffffff",
            border: "1px solid #ebe5dc",
            borderRadius: "0.875rem",
            padding: "1.25rem 1.5rem",
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "1rem",
            boxShadow: "0 2px 8px rgba(120, 80, 40, 0.03)",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
            <div
              style={{
                backgroundColor: "#ffedd5",
                color: "#ea580c",
                padding: "0.55rem",
                borderRadius: "0.75rem",
                border: "1px solid #fed7aa",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                flexShrink: 0,
              }}
            >
              <Phone size={18} />
            </div>
            <div>
              <h4 style={{ margin: 0, fontSize: "0.9375rem", fontWeight: "700", color: "#1c1917" }}>
                Campus Transport Dispatch & Emergency Coordination
              </h4>
              <p style={{ margin: "0.15rem 0 0 0", fontSize: "0.8125rem", color: "#78716c" }}>
                For breakdown notifications, route re-routing, or driver coordination: (041) 111-128-128 Ext: 142
              </p>
            </div>
          </div>

          <span
            style={{
              fontSize: "0.75rem",
              color: "#57534e",
              fontWeight: "600",
              backgroundColor: "#faf8f5",
              border: "1px solid #ebe5dc",
              padding: "0.35rem 0.75rem",
              borderRadius: "0.5rem",
            }}
          >
            FAST-NUCES CFD Transport Office
          </span>
        </div>
      </div>
    </Layout>
  );
};

export default AdminSchedules;

