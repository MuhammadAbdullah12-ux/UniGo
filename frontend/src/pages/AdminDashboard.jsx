/**
 * Transport Administration Portal Dashboard for UniGo (Day 18 & Day 19).
 * Features:
 *   - 4 Fleet KPI Overview cards connected to GET /admin/stats.
 *   - Comprehensive Fleet Routes Table with live seat occupancy progress bars.
 *   - Active/Inactive one-click toggle switch per route using PUT /routes/:id.
 *   - Add New Route Modal with field validation.
 *   - Edit Route Modal with capacity guard preventing reduction below taken seats.
 *   - Route Passenger Roster Modal (GET /routes/:id/students) with student category,
 *     trip type, and live fee verification status badges.
 *   - Wrapped in the unified role-aware Layout component.
 */

import React, { useState, useEffect } from "react";
import { useLocation } from "react-router-dom";
import {
  Bus,
  MapPin,
  Users,
  PlusCircle,
  Clock,
  DollarSign,
  AlertCircle,
  RefreshCw,
  Search,
  CheckCircle,
  Calendar,
  X,
  Edit2,
  Check,
  Eye,
  ChevronRight,
  ShieldCheck,
  AlertTriangle,
  ArrowUp,
  ArrowDown,
  Trash2,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import API from "../api/client";
import Layout from "../components/Layout";
import StatusBadge from "../components/StatusBadge";

const HOURS_12 = Array.from({ length: 12 }, (_, i) => String(i + 1));
const MINUTES_60 = Array.from({ length: 60 }, (_, i) => String(i).padStart(2, "0"));

// Parse strings like "7:05 AM" (or 24h "14:30") into discrete 12-hour selector parts
const parseTimeParts = (rawTime) => {
  if (!rawTime || !rawTime.trim()) {
    return { hour: "", minute: "", period: "AM" };
  }
  const match = rawTime.trim().match(/^(\d{1,2}):(\d{2})(?:\s*(AM|PM))?$/i);
  if (!match) {
    return { hour: "", minute: "", period: "AM" };
  }
  let hourNum = Number(match[1]);
  const minute = match[2].padStart(2, "0");
  let period = match[3] ? match[3].toUpperCase() : "";

  if (!period) {
    period = hourNum >= 12 ? "PM" : "AM";
    hourNum = hourNum % 12 || 12;
  } else if (hourNum === 0) {
    hourNum = 12;
  } else if (hourNum > 12) {
    hourNum = hourNum % 12 || 12;
  }

  return { hour: String(hourNum), minute, period };
};

const formatTimeParts = ({ hour, minute, period }) => {
  if (!hour) return "";
  const safeMinute = minute || "00";
  const safePeriod = period || "AM";
  return `${hour}:${safeMinute} ${safePeriod}`;
};

// Structured form editor for adding, reordering, and removing route pickup stops
const PickupStopsEditor = ({ stops, onChange }) => {
  const handleAddStop = () => {
    onChange([...stops, { location: "", time: "" }]);
  };

  const handleFieldChange = (index, field, value) => {
    const updated = stops.map((stop, idx) =>
      idx === index ? { ...stop, [field]: value } : stop
    );
    onChange(updated);
  };

  const handleTimePartChange = (index, part, value) => {
    const current = parseTimeParts(stops[index]?.time);
    let next = { ...current, [part]: value };

    if (part === "hour" && !value) {
      handleFieldChange(index, "time", "");
      return;
    }
    if (part === "hour" && value && !next.minute) {
      next.minute = "00";
    }
    if (part === "minute" && value && !next.hour) {
      next.hour = "7";
    }
    if (part === "period" && !next.hour) {
      next.hour = "7";
      if (!next.minute) next.minute = "00";
    }

    handleFieldChange(index, "time", formatTimeParts(next));
  };

  const handleMove = (index, direction) => {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= stops.length) return;
    const updated = [...stops];
    [updated[index], updated[targetIndex]] = [updated[targetIndex], updated[index]];
    onChange(updated);
  };

  const handleRemove = (index) => {
    onChange(stops.filter((_, idx) => idx !== index));
  };

  return (
    <div style={{ marginBottom: "1rem" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.5rem" }}>
        <label style={{ fontSize: "0.8125rem", fontWeight: "700", color: "#374151" }}>
          Pickup Points / Scheduled Stops ({stops.length})
        </label>
        <button
          type="button"
          onClick={handleAddStop}
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: "0.3rem",
            padding: "0.3rem 0.65rem",
            backgroundColor: "#eff6ff",
            color: "#1e40af",
            border: "1px solid #bfdbfe",
            borderRadius: "0.375rem",
            fontSize: "0.75rem",
            fontWeight: "700",
            cursor: "pointer",
          }}
        >
          <PlusCircle size={13} />
          <span>Add Stop</span>
        </button>
      </div>

      <div
        style={{
          border: "1px solid #cbd5e1",
          borderRadius: "0.5rem",
          backgroundColor: "#f8fafc",
          overflow: "hidden",
        }}
      >
        {stops.length > 0 && (
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "32px 1fr 215px 92px",
              gap: "0.5rem",
              alignItems: "center",
              padding: "0.5rem 0.75rem",
              backgroundColor: "#f1f5f9",
              borderBottom: "1px solid #e2e8f0",
              fontSize: "0.6875rem",
              fontWeight: "700",
              color: "#475569",
              textTransform: "uppercase",
              letterSpacing: "0.04em",
            }}
          >
            <span style={{ textAlign: "center" }}>#</span>
            <span>Stop Location</span>
            <span style={{ display: "inline-flex", alignItems: "center", gap: "0.3rem" }}>
              <Clock size={12} color="#2563eb" />
              <span>Pickup Time</span>
            </span>
            <span style={{ textAlign: "right" }}>Actions</span>
          </div>
        )}

        <div
          style={{
            maxHeight: "230px",
            overflowY: "auto",
            padding: "0.5rem",
            display: "flex",
            flexDirection: "column",
            gap: "0.45rem",
          }}
        >
          {stops.length === 0 ? (
            <div style={{ padding: "1.25rem 0.75rem", textAlign: "center", color: "#64748b", fontSize: "0.8125rem" }}>
              No pickup stops added yet. Click <strong>Add Stop</strong> to add stops and timings.
            </div>
          ) : (
            stops.map((stop, index) => {
              const { hour, minute, period } = parseTimeParts(stop.time);
              const timeSelectStyle = {
                padding: "0.25rem 0.15rem",
                border: "none",
                outline: "none",
                fontSize: "0.8125rem",
                fontWeight: "700",
                backgroundColor: "transparent",
                color: hour ? "#0f172a" : "#64748b",
                cursor: "pointer",
              };

              return (
                <div
                  key={index}
                  style={{
                    display: "grid",
                    gridTemplateColumns: "32px 1fr 215px 92px",
                    gap: "0.5rem",
                    alignItems: "center",
                    backgroundColor: "#ffffff",
                    padding: "0.4rem 0.5rem",
                    borderRadius: "0.375rem",
                    border: "1px solid #e2e8f0",
                  }}
                >
                  <span
                    style={{
                      fontSize: "0.75rem",
                      fontWeight: "700",
                      color: "#64748b",
                      textAlign: "center",
                    }}
                  >
                    {String(index + 1).padStart(2, "0")}
                  </span>

                  <input
                    type="text"
                    placeholder="Stop location (e.g. Chenab Garden)"
                    value={stop.location}
                    onChange={(e) => handleFieldChange(index, "location", e.target.value)}
                    style={{
                      width: "100%",
                      padding: "0.42rem 0.6rem",
                      borderRadius: "0.375rem",
                      border: "1px solid #cbd5e1",
                      fontSize: "0.8125rem",
                      boxSizing: "border-box",
                    }}
                  />

                  {/* Unified Pickup Time Picker Control */}
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      border: "1px solid #cbd5e1",
                      borderRadius: "0.375rem",
                      backgroundColor: "#f8fafc",
                      padding: "0.2rem 0.35rem",
                      boxSizing: "border-box",
                    }}
                  >
                    <div style={{ display: "flex", alignItems: "center", gap: "0.1rem" }}>
                      <Clock size={13} color="#2563eb" style={{ marginRight: "0.2rem", flexShrink: 0 }} />
                      <select
                        aria-label={`Stop ${index + 1} hour`}
                        value={hour}
                        onChange={(e) => handleTimePartChange(index, "hour", e.target.value)}
                        style={{ ...timeSelectStyle, width: "42px" }}
                      >
                        <option value="">Hr</option>
                        {HOURS_12.map((h) => (
                          <option key={h} value={h}>
                            {h}
                          </option>
                        ))}
                      </select>

                      <span style={{ fontWeight: "800", color: "#475569", fontSize: "0.8125rem" }}>:</span>

                      <select
                        aria-label={`Stop ${index + 1} minute`}
                        value={minute}
                        onChange={(e) => handleTimePartChange(index, "minute", e.target.value)}
                        style={{ ...timeSelectStyle, width: "46px" }}
                      >
                        <option value="">Min</option>
                        {MINUTES_60.map((m) => (
                          <option key={m} value={m}>
                            {m}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div
                      role="group"
                      aria-label={`Stop ${index + 1} AM or PM`}
                      style={{
                        display: "inline-flex",
                        backgroundColor: "#e2e8f0",
                        borderRadius: "0.25rem",
                        padding: "2px",
                        gap: "2px",
                      }}
                    >
                      {["AM", "PM"].map((p) => {
                        const isSelected = period === p;
                        return (
                          <button
                            key={p}
                            type="button"
                            onClick={() => handleTimePartChange(index, "period", p)}
                            style={{
                              padding: "0.2rem 0.42rem",
                              borderRadius: "0.2rem",
                              border: "none",
                              fontSize: "0.6875rem",
                              fontWeight: "700",
                              cursor: "pointer",
                              backgroundColor: isSelected ? "#1e3a8a" : "transparent",
                              color: isSelected ? "#ffffff" : "#475569",
                            }}
                          >
                            {p}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div style={{ display: "flex", alignItems: "center", justifyContent: "flex-end", gap: "0.25rem" }}>
                    <button
                      type="button"
                      onClick={() => handleMove(index, -1)}
                      disabled={index === 0}
                      title="Move stop up"
                      style={{
                        padding: "0.35rem",
                        borderRadius: "0.375rem",
                        border: "1px solid #e2e8f0",
                        backgroundColor: "#f8fafc",
                        color: index === 0 ? "#cbd5e1" : "#475569",
                        cursor: index === 0 ? "not-allowed" : "pointer",
                        display: "flex",
                      }}
                    >
                      <ArrowUp size={13} />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleMove(index, 1)}
                      disabled={index === stops.length - 1}
                      title="Move stop down"
                      style={{
                        padding: "0.35rem",
                        borderRadius: "0.375rem",
                        border: "1px solid #e2e8f0",
                        backgroundColor: "#f8fafc",
                        color: index === stops.length - 1 ? "#cbd5e1" : "#475569",
                        cursor: index === stops.length - 1 ? "not-allowed" : "pointer",
                        display: "flex",
                      }}
                    >
                      <ArrowDown size={13} />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRemove(index)}
                      title="Remove stop"
                      style={{
                        padding: "0.35rem",
                        borderRadius: "0.375rem",
                        border: "1px solid #fecaca",
                        backgroundColor: "#fef2f2",
                        color: "#dc2626",
                        cursor: "pointer",
                        display: "flex",
                      }}
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      <span style={{ fontSize: "0.6875rem", color: "#64748b", display: "block", marginTop: "0.3rem" }}>
        Enter stop names and timings separately — brackets and route arrows are formatted automatically.
      </span>
    </div>
  );
};

export const AdminDashboard = () => {
  const { user } = useAuth();
  const location = useLocation();

  // Data States
  const [routes, setRoutes] = useState([]);
  const [stats, setStats] = useState({
    total_routes: 0,
    active_routes: 0,
    total_seats: 0,
    seats_taken: 0,
    registered_students: 0,
    occupancy_percentage: 0,
  });
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");

  // Add Route Modal State
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [newRoute, setNewRoute] = useState({
    name: "",
    stops: [{ location: "", time: "" }],
    fee_amount: 36000,
    seats_total: 55,
  });

  // Edit Route Modal State
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editingRoute, setEditingRoute] = useState(null);
  const [editForm, setEditForm] = useState({
    name: "",
    stops: [],
    fee_amount: 36000,
    seats_total: 55,
    is_active: true,
  });

  // Route Passenger Roster Modal State (Day 19 Step 4)
  const [isRosterModalOpen, setIsRosterModalOpen] = useState(false);
  const [rosterRoute, setRosterRoute] = useState(null);
  const [rosterStudents, setRosterStudents] = useState([]);
  const [loadingRoster, setLoadingRoster] = useState(false);

  // Route Pickup Points Table Modal State
  const [isStopsModalOpen, setIsStopsModalOpen] = useState(false);
  const [stopsRoute, setStopsRoute] = useState(null);

  const [submitting, setSubmitting] = useState(false);
  const [modalError, setModalError] = useState("");

  // Avoid duplicating "Route N:" when route.name already begins with "Route"
  const formatRouteTitle = (route) => {
    const name = route?.name?.trim();
    if (!name) return `Route ${route?.id ?? ""}`;
    return /^route\b/i.test(name) ? name : `Route ${route.id}: ${name}`;
  };

  // Parse delimited pickup_points string into structured stop rows for readable table display
  const parsePickupPoints = (rawPoints) => {
    if (!rawPoints || !rawPoints.trim()) return [];
    const trimmed = rawPoints.trim();
    const hasPrimaryDelimiter = /(?:->|\||\r?\n)/.test(trimmed);
    const segments = (hasPrimaryDelimiter
      ? trimmed.split(/\s*(?:->|\||\r?\n)\s*/)
      : trimmed.split(/\s*,\s*/)
    )
      .map((item) => item.trim())
      .filter(Boolean);

    return segments.map((segment, index) => {
      const match = segment.match(/^(.*?)\s*\(([^()]+)\)\s*$/);
      let location = segment;
      let time = "";

      if (match && /\d{1,2}:\d{2}|\b(?:am|pm)\b/i.test(match[2])) {
        location = match[1].trim();
        time = match[2].trim();
      }

      const isFirst = index === 0;
      const isLast = index === segments.length - 1 && segments.length > 1;
      const isCampus = /\bcampus\b/i.test(location);

      return {
        order: index + 1,
        location,
        time,
        stage: isFirst ? "Starting Point" : isCampus || isLast ? "Final Destination" : "Pickup Stop",
      };
    });
  };

  // Serialize structured stop rows back into the backend's delimited pickup_points string
  const serializePickupPoints = (stops) => {
    const formatted = (stops || [])
      .map((s) => ({
        location: (s.location || "").trim(),
        time: (s.time || "").trim(),
      }))
      .filter((s) => s.location.length > 0)
      .map((s) => (s.time ? `${s.location} (${s.time})` : s.location))
      .join(" -> ");
    return formatted || null;
  };

  // Fetch all transport routes (including inactive for admin) & fleet metrics
  const fetchFleetData = async () => {
    try {
      setLoading(true);

      // Fetch routes with seat occupancy
      const routesRes = await API.get("/routes?include_inactive=true");
      setRoutes(routesRes.data || []);

      // Fetch admin stats
      try {
        const statsRes = await API.get("/admin/stats");
        setStats(statsRes.data);
      } catch (statsErr) {
        // Fallback calculations if token permissions differ
        const list = routesRes.data || [];
        const activeCount = list.filter((r) => r.is_active).length;
        const totalCapacity = list.filter((r) => r.is_active).reduce((acc, r) => acc + (r.seats_total || 55), 0);
        const totalTaken = list.reduce((acc, r) => acc + (r.seats_taken || 0), 0);
        setStats({
          total_routes: list.length,
          active_routes: activeCount,
          total_seats: totalCapacity,
          seats_taken: totalTaken,
          registered_students: totalTaken,
          occupancy_percentage: totalCapacity > 0 ? Math.round((totalTaken / totalCapacity) * 100) : 0,
        });
      }
    } catch (err) {
      console.error("Failed to load transport fleet data:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchFleetData();
  }, []);

  // Filter routes by search query
  const filteredRoutes = routes.filter((r) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      r.name?.toLowerCase().includes(q) ||
      r.pickup_points?.toLowerCase().includes(q) ||
      String(r.id).includes(q)
    );
  });

  // Open Edit Route Modal
  const openEditModal = (route) => {
    setEditingRoute(route);
    setEditForm({
      name: route.name,
      stops: parsePickupPoints(route.pickup_points).map(({ location, time }) => ({
        location,
        time,
      })),
      fee_amount: route.fee_amount,
      seats_total: route.seats_total,
      is_active: route.is_active,
    });
    setModalError("");
    setIsEditModalOpen(true);
  };

  // Toggle Route Active / Inactive Switch
  const handleToggleActive = async (route) => {
    try {
      await API.put(`/routes/${route.id}`, {
        is_active: !route.is_active,
      });
      await fetchFleetData();
    } catch (err) {
      console.error("Failed to toggle route status:", err);
      alert(err.response?.data?.detail || "Could not toggle route status.");
    }
  };

  // Handle Create Route Submit
  const handleCreateRoute = async (e) => {
    e.preventDefault();
    if (!newRoute.name.trim()) {
      setModalError("Please provide a descriptive route name.");
      return;
    }

    try {
      setSubmitting(true);
      setModalError("");
      await API.post("/routes", {
        name: newRoute.name.trim(),
        pickup_points: serializePickupPoints(newRoute.stops),
        fee_amount: Number(newRoute.fee_amount) || 36000,
        seats_total: Number(newRoute.seats_total) || 55,
        is_active: true,
      });
      setIsAddModalOpen(false);
      setNewRoute({ name: "", stops: [{ location: "", time: "" }], fee_amount: 36000, seats_total: 55 });
      await fetchFleetData();
    } catch (err) {
      console.error("Failed to create route:", err);
      setModalError(err.response?.data?.detail || "Failed to create route");
    } finally {
      setSubmitting(false);
    }
  };

  // Handle Edit Route Submit with Capacity Guard Validation
  const handleUpdateRoute = async (e) => {
    e.preventDefault();
    if (!editingRoute) return;

    const seatsTotal = Number(editForm.seats_total);
    const seatsTaken = editingRoute.seats_taken || 0;

    // Safety guard: refuse capacity lower than booked seats
    if (seatsTotal < seatsTaken) {
      setModalError(
        `Cannot reduce total seats to ${seatsTotal} because ${seatsTaken} students are already registered on this route.`
      );
      return;
    }

    try {
      setSubmitting(true);
      setModalError("");
      await API.put(`/routes/${editingRoute.id}`, {
        name: editForm.name.trim(),
        pickup_points: serializePickupPoints(editForm.stops),
        fee_amount: Number(editForm.fee_amount) || 36000,
        seats_total: seatsTotal,
        is_active: editForm.is_active,
      });
      setIsEditModalOpen(false);
      setEditingRoute(null);
      await fetchFleetData();
    } catch (err) {
      console.error("Failed to update route:", err);
      setModalError(err.response?.data?.detail || "Failed to update route.");
    } finally {
      setSubmitting(false);
    }
  };

  // Open Pickup Points Table Modal
  const openStopsModal = (route) => {
    setStopsRoute(route);
    setIsStopsModalOpen(true);
  };

  // Open Route Passenger Roster Modal (Day 19 Step 4)
  const openRosterModal = async (route) => {
    setRosterRoute(route);
    setIsRosterModalOpen(true);
    setLoadingRoster(true);
    try {
      const res = await API.get(`/routes/${route.id}/students`);
      setRosterStudents(res.data || []);
    } catch (err) {
      console.error("Failed to fetch route students:", err);
      setRosterStudents([]);
    } finally {
      setLoadingRoster(false);
    }
  };

  return (
    <Layout>
      <div style={{ maxWidth: "1280px", margin: "0 auto", padding: "1.5rem" }}>
        {/* =====================================================================
            1. Title Bar & Quick Actions
        ===================================================================== */}
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "flex-start",
            marginBottom: "1.75rem",
            flexWrap: "wrap",
            gap: "1rem",
          }}
        >
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: "0.625rem" }}>
              {/* Reference Soft Peach Squircle Logo Badge */}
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
                <Bus size={22} />
              </div>
              <div>
                <h1 style={{ margin: 0, fontSize: "1.5rem", fontWeight: "700", color: "#1c1917", letterSpacing: "-0.01em", lineHeight: "1.25" }}>
                  Campus Fleet Operations
                </h1>
              </div>
            </div>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: "0.625rem" }}>
            <button
              onClick={fetchFleetData}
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
              <span>Refresh</span>
            </button>

            <button
              onClick={() => {
                setModalError("");
                setIsAddModalOpen(true);
              }}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "0.375rem",
                padding: "0.5rem 1rem",
                backgroundColor: "#c2410c",
                color: "#ffffff",
                border: "none",
                borderRadius: "0.5rem",
                fontSize: "0.8125rem",
                fontWeight: "600",
                cursor: "pointer",
                boxShadow: "0 2px 6px rgba(194, 65, 12, 0.25)",
                transition: "background 0.15s ease",
              }}
              onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = "#9a3412")}
              onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = "#c2410c")}
            >
              <PlusCircle size={15} />
              <span>Add New Route</span>
            </button>
          </div>
        </div>

        {/* =====================================================================
            2. 4 Fleet Overview KPI Cards
        ===================================================================== */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: "1rem", marginBottom: "1.5rem" }}>
          {/* Card 1: Active Routes */}
          <div
            style={{
              backgroundColor: "#ffffff",
              padding: "1.25rem 1.5rem",
              borderRadius: "0.875rem",
              border: "1px solid #ebe5dc",
              boxShadow: "0 2px 8px rgba(120, 80, 40, 0.03)",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.625rem" }}>
              <span style={{ fontSize: "0.75rem", color: "#78716c", fontWeight: "600", textTransform: "uppercase", letterSpacing: "0.04em" }}>
                Active Campus Routes
              </span>
              <div style={{ backgroundColor: "#ffedd5", color: "#ea580c", border: "1px solid #fed7aa", padding: "0.45rem", borderRadius: "0.625rem" }}>
                <Bus size={18} />
              </div>
            </div>
            <p style={{ margin: "0 0 0.25rem 0", fontSize: "1.5rem", fontWeight: "700", color: "#1c1917" }}>
              {stats.active_routes} <span style={{ fontSize: "0.9375rem", color: "#78716c", fontWeight: "500" }}>/ {stats.total_routes} total</span>
            </p>
            <span style={{ fontSize: "0.8125rem", color: "#78716c" }}>Covering all campus sectors</span>
          </div>

          {/* Card 2: Total Seats */}
          <div
            style={{
              backgroundColor: "#ffffff",
              padding: "1.25rem 1.5rem",
              borderRadius: "0.875rem",
              border: "1px solid #ebe5dc",
              boxShadow: "0 2px 8px rgba(120, 80, 40, 0.03)",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.625rem" }}>
              <span style={{ fontSize: "0.75rem", color: "#78716c", fontWeight: "600", textTransform: "uppercase", letterSpacing: "0.04em" }}>
                Total Fleet Capacity
              </span>
              <div style={{ backgroundColor: "#ffedd5", color: "#ea580c", border: "1px solid #fed7aa", padding: "0.45rem", borderRadius: "0.625rem" }}>
                <Users size={18} />
              </div>
            </div>
            <p style={{ margin: "0 0 0.25rem 0", fontSize: "1.5rem", fontWeight: "700", color: "#1c1917" }}>
              {Number(stats.total_seats).toLocaleString()} Seats
            </p>
            <span style={{ fontSize: "0.8125rem", color: "#78716c" }}>Across operational university buses</span>
          </div>

          {/* Card 3: Enrolled Students */}
          <div
            style={{
              backgroundColor: "#ffffff",
              padding: "1.25rem 1.5rem",
              borderRadius: "0.875rem",
              border: "1px solid #ebe5dc",
              boxShadow: "0 2px 8px rgba(120, 80, 40, 0.03)",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.625rem" }}>
              <span style={{ fontSize: "0.75rem", color: "#78716c", fontWeight: "600", textTransform: "uppercase", letterSpacing: "0.04em" }}>
                Enrolled Students
              </span>
              <div style={{ backgroundColor: "#ffedd5", color: "#ea580c", border: "1px solid #fed7aa", padding: "0.45rem", borderRadius: "0.625rem" }}>
                <CheckCircle size={18} />
              </div>
            </div>
            <p style={{ margin: "0 0 0.25rem 0", fontSize: "1.5rem", fontWeight: "700", color: "#1c1917" }}>
              {stats.seats_taken} Seats
            </p>
            <span style={{ fontSize: "0.8125rem", color: "#78716c" }}>Confirmed student registrations</span>
          </div>

          {/* Card 4: Overall Occupancy */}
          <div
            style={{
              backgroundColor: "#ffffff",
              padding: "1.25rem 1.5rem",
              borderRadius: "0.875rem",
              border: "1px solid #ebe5dc",
              boxShadow: "0 2px 8px rgba(120, 80, 40, 0.03)",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.625rem" }}>
              <span style={{ fontSize: "0.75rem", color: "#78716c", fontWeight: "600", textTransform: "uppercase", letterSpacing: "0.04em" }}>
                Overall Occupancy
              </span>
              <div style={{ backgroundColor: "#ffedd5", color: "#ea580c", border: "1px solid #fed7aa", padding: "0.45rem", borderRadius: "0.625rem" }}>
                <Users size={18} />
              </div>
            </div>
            <p style={{ margin: "0 0 0.25rem 0", fontSize: "1.5rem", fontWeight: "700", color: "#1c1917" }}>
              {stats.occupancy_percentage}%
            </p>
            <div style={{ width: "100%", height: "6px", backgroundColor: "#faf8f5", border: "1px solid #ebe5dc", borderRadius: "9999px", marginTop: "0.5rem", overflow: "hidden" }}>
              <div
                style={{
                  width: `${Math.min(100, stats.occupancy_percentage)}%`,
                  height: "100%",
                  backgroundColor: stats.occupancy_percentage > 85 ? "#c2410c" : "#ea580c",
                  borderRadius: "9999px",
                }}
              />
            </div>
          </div>
        </div>

        {/* =====================================================================
            3. Departure Protocols Alert Banner
        ===================================================================== */}
        <div
          style={{
            backgroundColor: "#fffaf5",
            border: "1px solid #fed7aa",
            borderLeft: "4px solid #ea580c",
            borderRadius: "0.875rem",
            padding: "1rem 1.25rem",
            marginBottom: "1.75rem",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: "0.75rem",
            boxShadow: "0 2px 8px rgba(234, 88, 12, 0.04)",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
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
              <h4 style={{ margin: 0, fontSize: "0.9375rem", fontWeight: "700", color: "#1c1917" }}>
                Campus Bus Departure Protocols (Fall 2026)
              </h4>
              <p style={{ margin: "0.15rem 0 0 0", fontSize: "0.8125rem", color: "#57534e" }}>
                Mon–Thu regular departures at <strong>4:50 PM</strong>. Special Friday & exam departures leave early at <strong>2:00 PM</strong>.
              </p>
            </div>
          </div>
          <span
            style={{
              backgroundColor: "#f0fdf4",
              color: "#15803d",
              padding: "0.25rem 0.65rem",
              borderRadius: "9999px",
              fontSize: "0.75rem",
              fontWeight: "600",
              border: "1px solid #bbf7d0",
            }}
          >
            ✓ Early Protocol Active
          </span>
        </div>

        {/* =====================================================================
            4. Routes Fleet Table with Edit & Roster Actions
        ===================================================================== */}
        <div
          style={{
            backgroundColor: "#ffffff",
            borderRadius: "0.875rem",
            border: "1px solid #ebe5dc",
            boxShadow: "0 2px 8px rgba(120, 80, 40, 0.03)",
            overflow: "hidden",
          }}
        >
          {/* Table Header Controls */}
          <div
            style={{
              padding: "1.25rem 1.5rem",
              borderBottom: "1px solid #ebe5dc",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              flexWrap: "wrap",
              gap: "1rem",
            }}
          >
            <div>
              <h3 style={{ margin: 0, fontSize: "1.0625rem", fontWeight: "700", color: "#1c1917" }}>
                Campus Bus Fleet & Route Management
              </h3>
            </div>

            {/* Search Input */}
            <div style={{ position: "relative", minWidth: "260px" }}>
              <Search size={15} style={{ position: "absolute", left: "10px", top: "10px", color: "#78716c" }} />
              <input
                type="text"
                placeholder="Search routes or stops..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                style={{
                  width: "100%",
                  padding: "0.5rem 0.75rem 0.5rem 2rem",
                  borderRadius: "0.5rem",
                  border: "1px solid #ebe5dc",
                  backgroundColor: "#faf8f5",
                  fontSize: "0.8125rem",
                  color: "#1c1917",
                  outline: "none",
                  boxSizing: "border-box",
                  transition: "all 0.15s ease",
                }}
                onFocus={(e) => {
                  e.target.style.backgroundColor = "#ffffff";
                  e.target.style.borderColor = "#ea580c";
                  e.target.style.boxShadow = "0 0 0 3px rgba(234, 88, 12, 0.1)";
                }}
                onBlur={(e) => {
                  e.target.style.backgroundColor = "#faf8f5";
                  e.target.style.borderColor = "#ebe5dc";
                  e.target.style.boxShadow = "none";
                }}
              />
            </div>
          </div>

          {/* Table Content */}
          {loading && routes.length === 0 ? (
            <div style={{ padding: "3rem", textAlign: "center", color: "#78716c" }}>
              <RefreshCw size={24} className="spin" style={{ margin: "0 auto 0.5rem auto", color: "#c2410c" }} />
              <p style={{ margin: 0, fontSize: "0.875rem", fontWeight: "600" }}>Loading route records...</p>
            </div>
          ) : filteredRoutes.length === 0 ? (
            <div style={{ padding: "3rem", textAlign: "center", color: "#78716c" }}>
              <p style={{ margin: 0, fontSize: "0.875rem" }}>No routes match your search criteria.</p>
            </div>
          ) : (
            <div style={{ overflowX: "auto" }}>
              <table style={{ width: "100%", borderCollapse: "collapse", textAlign: "left", fontSize: "0.8125rem" }}>
                <thead>
                  <tr style={{ backgroundColor: "#faf8f5", borderBottom: "1px solid #ebe5dc", color: "#78716c", fontSize: "0.75rem", textTransform: "uppercase", letterSpacing: "0.04em" }}>
                    <th style={{ padding: "0.75rem 1.5rem" }}>Route ID & Title</th>
                    <th style={{ padding: "0.75rem 1rem" }}>Pickup Points</th>
                    <th style={{ padding: "0.75rem 1rem" }}>Semester Fee</th>
                    <th style={{ padding: "0.75rem 1.5rem", minWidth: "220px" }}>Seat Occupancy</th>
                    <th style={{ padding: "0.75rem 1rem", textAlign: "center" }}>Active Switch</th>
                    <th style={{ padding: "0.75rem 1.5rem", textAlign: "right" }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredRoutes.map((r) => {
                    const capacity = r.seats_total || 55;
                    const taken = r.seats_taken || 0;
                    const percent = Math.min(100, Math.round((taken / capacity) * 100));

                    return (
                      <tr
                        key={r.id}
                        style={{
                          borderBottom: "1px solid #f5f0e8",
                          transition: "background 0.15s ease",
                          opacity: r.is_active ? 1 : 0.65,
                        }}
                        onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = "#faf8f5")}
                        onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = "transparent")}
                      >
                        {/* Title */}
                        <td style={{ padding: "0.875rem 1.5rem" }}>
                          <div style={{ fontWeight: "700", color: "#1c1917" }}>{formatRouteTitle(r)}</div>
                          <div style={{ fontSize: "0.75rem", color: "#78716c" }}>FAST-NUCES Dedicated Transit</div>
                        </td>

                        {/* Stops */}
                        <td style={{ padding: "0.875rem 1rem" }}>
                          <button
                            onClick={() => openStopsModal(r)}
                            title="View pickup points schedule table"
                            style={{
                              display: "inline-flex",
                              alignItems: "center",
                              gap: "0.375rem",
                              padding: "0.375rem 0.75rem",
                              backgroundColor: "#fff7ed",
                              color: "#c2410c",
                              border: "1px solid #fed7aa",
                              borderRadius: "0.375rem",
                              fontSize: "0.75rem",
                              fontWeight: "700",
                              cursor: "pointer",
                              whiteSpace: "nowrap",
                            }}
                          >
                            <MapPin size={13} color="#ea580c" />
                            <span>View Stops</span>
                          </button>
                        </td>

                        {/* Fee */}
                        <td style={{ padding: "0.875rem 1rem", fontWeight: "700", color: "#1c1917" }}>
                          Rs. {Number(r.fee_amount).toLocaleString()}
                        </td>

                        {/* Seat Occupancy Progress Bar */}
                        <td style={{ padding: "0.875rem 1.5rem" }}>
                          <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.75rem", marginBottom: "0.25rem" }}>
                            <span style={{ fontWeight: "600", color: "#1c1917" }}>
                              {taken} / {capacity} seats
                            </span>
                            <span style={{ color: percent > 85 ? "#c2410c" : percent > 60 ? "#ea580c" : "#15803d", fontWeight: "700" }}>
                              {percent}%
                            </span>
                          </div>
                          <div style={{ width: "100%", height: "6px", backgroundColor: "#faf8f5", border: "1px solid #ebe5dc", borderRadius: "9999px", overflow: "hidden" }}>
                            <div
                              style={{
                                width: `${percent}%`,
                                height: "100%",
                                backgroundColor: percent > 85 ? "#c2410c" : percent > 60 ? "#ea580c" : "#10b981",
                                borderRadius: "9999px",
                                transition: "width 0.3s ease",
                              }}
                            />
                          </div>
                        </td>

                        {/* Active / Inactive Toggle Switch */}
                        <td style={{ padding: "0.875rem 1rem", textAlign: "center" }}>
                          <button
                            onClick={() => handleToggleActive(r)}
                            title={r.is_active ? "Click to deactivate route" : "Click to activate route"}
                            style={{
                              display: "inline-flex",
                              alignItems: "center",
                              gap: "0.375rem",
                              padding: "0.25rem 0.625rem",
                              borderRadius: "9999px",
                              border: `1px solid ${r.is_active ? "#bbf7d0" : "#ebe5dc"}`,
                              backgroundColor: r.is_active ? "#f0fdf4" : "#faf8f5",
                              color: r.is_active ? "#15803d" : "#78716c",
                              fontSize: "0.75rem",
                              fontWeight: "600",
                              cursor: "pointer",
                              transition: "all 0.15s ease",
                            }}
                          >
                            <span
                              style={{
                                width: "6px",
                                height: "6px",
                                borderRadius: "50%",
                                backgroundColor: r.is_active ? "#10b981" : "#a8a29e",
                              }}
                            />
                            <span>{r.is_active ? "Active" : "Inactive"}</span>
                          </button>
                        </td>

                        {/* Action Buttons: Edit & Roster */}
                        <td style={{ padding: "0.875rem 1.5rem", textAlign: "right" }}>
                          <div style={{ display: "flex", justifyContent: "flex-end", alignItems: "center", gap: "0.5rem" }}>
                            {/* Passenger Roster Button */}
                            <button
                              onClick={() => openRosterModal(r)}
                              title="View student passenger roster"
                              style={{
                                display: "inline-flex",
                                alignItems: "center",
                                gap: "0.25rem",
                                padding: "0.35rem 0.65rem",
                                backgroundColor: "#ffffff",
                                color: "#c2410c",
                                border: "1px solid #fed7aa",
                                borderRadius: "0.5rem",
                                fontSize: "0.75rem",
                                fontWeight: "600",
                                cursor: "pointer",
                                transition: "all 0.15s ease",
                              }}
                              onMouseEnter={(e) => {
                                e.currentTarget.style.backgroundColor = "#fff7ed";
                                e.currentTarget.style.borderColor = "#fdba74";
                              }}
                              onMouseLeave={(e) => {
                                e.currentTarget.style.backgroundColor = "#ffffff";
                                e.currentTarget.style.borderColor = "#fed7aa";
                              }}
                            >
                              <Users size={13} />
                              <span>Roster ({taken})</span>
                            </button>

                            {/* Edit Route Button */}
                            <button
                              onClick={() => openEditModal(r)}
                              title="Edit route details & capacity"
                              style={{
                                display: "inline-flex",
                                alignItems: "center",
                                gap: "0.25rem",
                                padding: "0.35rem 0.65rem",
                                backgroundColor: "#ffffff",
                                color: "#57534e",
                                border: "1px solid #ebe5dc",
                                borderRadius: "0.5rem",
                                fontSize: "0.75rem",
                                fontWeight: "600",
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
                              <Edit2 size={13} />
                              <span>Edit</span>
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* =========================================================================
          Add Route Modal (Warm Orange & Peach Theme)
      ========================================================================= */}
      {isAddModalOpen && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            backgroundColor: "rgba(15, 23, 42, 0.6)",
            backdropFilter: "blur(3px)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 1200,
            padding: "1rem",
          }}
        >
          <div
            style={{
              backgroundColor: "#ffffff",
              borderRadius: "1rem",
              width: "100%",
              maxWidth: "720px",
              maxHeight: "90vh",
              display: "flex",
              flexDirection: "column",
              boxShadow: "0 25px 50px -12px rgba(0, 0, 0, 0.25)",
              overflow: "hidden",
              border: "1px solid #ebe5dc",
            }}
          >
            <div
              style={{
                padding: "1.25rem 1.5rem",
                backgroundColor: "#fffaf5",
                borderBottom: "1px solid #fed7aa",
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                flexShrink: 0,
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: "0.625rem" }}>
                <div
                  style={{
                    backgroundColor: "#ffedd5",
                    color: "#ea580c",
                    padding: "0.5rem",
                    borderRadius: "0.625rem",
                    border: "1px solid #fed7aa",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <Bus size={18} />
                </div>
                <div>
                  <h3 style={{ margin: 0, fontSize: "1.0625rem", fontWeight: "700", color: "#1c1917" }}>
                    Add New Campus Bus Route
                  </h3>
                  <span style={{ fontSize: "0.75rem", color: "#78716c" }}>
                    Register a new route, pickup sectors, fee, and capacity.
                  </span>
                </div>
              </div>
              <button
                onClick={() => setIsAddModalOpen(false)}
                style={{
                  background: "transparent",
                  border: "none",
                  color: "#78716c",
                  cursor: "pointer",
                  padding: "0.25rem",
                  borderRadius: "0.375rem",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  transition: "color 0.15s ease",
                }}
                onMouseEnter={(e) => (e.currentTarget.style.color = "#1c1917")}
                onMouseLeave={(e) => (e.currentTarget.style.color = "#78716c")}
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleCreateRoute} style={{ padding: "1.5rem", overflowY: "auto" }}>
              {modalError && (
                <div
                  style={{
                    backgroundColor: "#fef2f2",
                    border: "1px solid #fecaca",
                    color: "#991b1b",
                    padding: "0.75rem 1rem",
                    borderRadius: "0.5rem",
                    marginBottom: "1.25rem",
                    fontSize: "0.8125rem",
                    display: "flex",
                    alignItems: "flex-start",
                    gap: "0.5rem",
                  }}
                >
                  <AlertCircle size={16} style={{ marginTop: "2px", flexShrink: 0 }} />
                  <span>{modalError}</span>
                </div>
              )}

              <div style={{ marginBottom: "1rem" }}>
                <label style={{ display: "block", fontSize: "0.75rem", fontWeight: "600", color: "#78716c", textTransform: "uppercase", letterSpacing: "0.04em", marginBottom: "0.375rem" }}>
                  Route Title *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Route 18 - Sargodha Road"
                  value={newRoute.name}
                  onChange={(e) => setNewRoute({ ...newRoute, name: e.target.value })}
                  style={{
                    width: "100%",
                    padding: "0.625rem 0.75rem",
                    borderRadius: "0.5rem",
                    border: "1px solid #ebe5dc",
                    backgroundColor: "#faf8f5",
                    fontSize: "0.875rem",
                    color: "#1c1917",
                    boxSizing: "border-box",
                    outline: "none",
                    transition: "all 0.15s ease",
                  }}
                  onFocus={(e) => {
                    e.target.style.backgroundColor = "#ffffff";
                    e.target.style.borderColor = "#ea580c";
                    e.target.style.boxShadow = "0 0 0 3px rgba(234, 88, 12, 0.1)";
                  }}
                  onBlur={(e) => {
                    e.target.style.backgroundColor = "#faf8f5";
                    e.target.style.borderColor = "#ebe5dc";
                    e.target.style.boxShadow = "none";
                  }}
                />
              </div>

              <PickupStopsEditor
                stops={newRoute.stops}
                onChange={(stops) => setNewRoute({ ...newRoute, stops })}
              />

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem", marginBottom: "1.5rem" }}>
                <div>
                  <label style={{ display: "block", fontSize: "0.75rem", fontWeight: "600", color: "#78716c", textTransform: "uppercase", letterSpacing: "0.04em", marginBottom: "0.375rem" }}>
                    Semester Fee (PKR) *
                  </label>
                  <input
                    type="number"
                    min={1000}
                    value={newRoute.fee_amount}
                    onChange={(e) => setNewRoute({ ...newRoute, fee_amount: e.target.value })}
                    style={{
                      width: "100%",
                      padding: "0.625rem 0.75rem",
                      borderRadius: "0.5rem",
                      border: "1px solid #ebe5dc",
                      backgroundColor: "#faf8f5",
                      fontSize: "0.875rem",
                      color: "#1c1917",
                      boxSizing: "border-box",
                      outline: "none",
                      transition: "all 0.15s ease",
                    }}
                    onFocus={(e) => {
                      e.target.style.backgroundColor = "#ffffff";
                      e.target.style.borderColor = "#ea580c";
                      e.target.style.boxShadow = "0 0 0 3px rgba(234, 88, 12, 0.1)";
                    }}
                    onBlur={(e) => {
                      e.target.style.backgroundColor = "#faf8f5";
                      e.target.style.borderColor = "#ebe5dc";
                      e.target.style.boxShadow = "none";
                    }}
                  />
                </div>

                <div>
                  <label style={{ display: "block", fontSize: "0.75rem", fontWeight: "600", color: "#78716c", textTransform: "uppercase", letterSpacing: "0.04em", marginBottom: "0.375rem" }}>
                    Bus Seating Capacity *
                  </label>
                  <input
                    type="number"
                    min={10}
                    max={100}
                    value={newRoute.seats_total}
                    onChange={(e) => setNewRoute({ ...newRoute, seats_total: e.target.value })}
                    style={{
                      width: "100%",
                      padding: "0.625rem 0.75rem",
                      borderRadius: "0.5rem",
                      border: "1px solid #ebe5dc",
                      backgroundColor: "#faf8f5",
                      fontSize: "0.875rem",
                      color: "#1c1917",
                      boxSizing: "border-box",
                      outline: "none",
                      transition: "all 0.15s ease",
                    }}
                    onFocus={(e) => {
                      e.target.style.backgroundColor = "#ffffff";
                      e.target.style.borderColor = "#ea580c";
                      e.target.style.boxShadow = "0 0 0 3px rgba(234, 88, 12, 0.1)";
                    }}
                    onBlur={(e) => {
                      e.target.style.backgroundColor = "#faf8f5";
                      e.target.style.borderColor = "#ebe5dc";
                      e.target.style.boxShadow = "none";
                    }}
                  />
                </div>
              </div>

              <div style={{ display: "flex", justifyContent: "flex-end", gap: "0.75rem" }}>
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  style={{
                    padding: "0.5rem 1rem",
                    border: "1px solid #ebe5dc",
                    backgroundColor: "#ffffff",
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
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  style={{
                    padding: "0.5rem 1.25rem",
                    backgroundColor: "#c2410c",
                    color: "#ffffff",
                    border: "none",
                    borderRadius: "0.5rem",
                    fontSize: "0.8125rem",
                    fontWeight: "700",
                    cursor: "pointer",
                    boxShadow: "0 2px 6px rgba(194, 65, 12, 0.25)",
                    transition: "background 0.15s ease",
                  }}
                  onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = "#9a3412")}
                  onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = "#c2410c")}
                >
                  {submitting ? "Adding Route..." : "Create Route"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* =========================================================================
          Edit Route Modal with Capacity Guard Validation (Warm Orange & Peach Theme)
      ========================================================================= */}
      {isEditModalOpen && editingRoute && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            backgroundColor: "rgba(15, 23, 42, 0.6)",
            backdropFilter: "blur(3px)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 1200,
            padding: "1rem",
          }}
        >
          <div
            style={{
              backgroundColor: "#ffffff",
              borderRadius: "1rem",
              width: "100%",
              maxWidth: "720px",
              maxHeight: "90vh",
              display: "flex",
              flexDirection: "column",
              boxShadow: "0 25px 50px -12px rgba(0, 0, 0, 0.25)",
              overflow: "hidden",
              border: "1px solid #ebe5dc",
            }}
          >
            <div
              style={{
                padding: "1.25rem 1.5rem",
                backgroundColor: "#fffaf5",
                borderBottom: "1px solid #fed7aa",
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                flexShrink: 0,
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: "0.625rem" }}>
                <div
                  style={{
                    backgroundColor: "#ffedd5",
                    color: "#ea580c",
                    padding: "0.5rem",
                    borderRadius: "0.625rem",
                    border: "1px solid #fed7aa",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <Edit2 size={18} />
                </div>
                <div>
                  <h3 style={{ margin: 0, fontSize: "1.0625rem", fontWeight: "700", color: "#1c1917" }}>
                    Edit {formatRouteTitle(editingRoute)}
                  </h3>
                  <span style={{ fontSize: "0.75rem", color: "#78716c" }}>
                    Update route details, stops, fare, and bus seating capacity.
                  </span>
                </div>
              </div>
              <button
                onClick={() => setIsEditModalOpen(false)}
                style={{
                  background: "transparent",
                  border: "none",
                  color: "#78716c",
                  cursor: "pointer",
                  padding: "0.25rem",
                  borderRadius: "0.375rem",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  transition: "color 0.15s ease",
                }}
                onMouseEnter={(e) => (e.currentTarget.style.color = "#1c1917")}
                onMouseLeave={(e) => (e.currentTarget.style.color = "#78716c")}
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleUpdateRoute} style={{ padding: "1.5rem", overflowY: "auto" }}>
              {modalError && (
                <div
                  style={{
                    backgroundColor: "#fef2f2",
                    border: "1px solid #fecaca",
                    color: "#991b1b",
                    padding: "0.75rem 1rem",
                    borderRadius: "0.5rem",
                    marginBottom: "1.25rem",
                    fontSize: "0.8125rem",
                    display: "flex",
                    alignItems: "flex-start",
                    gap: "0.5rem",
                  }}
                >
                  <AlertCircle size={16} style={{ marginTop: "2px", flexShrink: 0 }} />
                  <span>{modalError}</span>
                </div>
              )}

              <div style={{ marginBottom: "1rem" }}>
                <label style={{ display: "block", fontSize: "0.75rem", fontWeight: "600", color: "#78716c", textTransform: "uppercase", letterSpacing: "0.04em", marginBottom: "0.375rem" }}>
                  Route Title *
                </label>
                <input
                  type="text"
                  required
                  value={editForm.name}
                  onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                  style={{
                    width: "100%",
                    padding: "0.625rem 0.75rem",
                    borderRadius: "0.5rem",
                    border: "1px solid #ebe5dc",
                    backgroundColor: "#faf8f5",
                    fontSize: "0.875rem",
                    color: "#1c1917",
                    boxSizing: "border-box",
                    outline: "none",
                    transition: "all 0.15s ease",
                  }}
                  onFocus={(e) => {
                    e.target.style.backgroundColor = "#ffffff";
                    e.target.style.borderColor = "#ea580c";
                    e.target.style.boxShadow = "0 0 0 3px rgba(234, 88, 12, 0.1)";
                  }}
                  onBlur={(e) => {
                    e.target.style.backgroundColor = "#faf8f5";
                    e.target.style.borderColor = "#ebe5dc";
                    e.target.style.boxShadow = "none";
                  }}
                />
              </div>

              <PickupStopsEditor
                stops={editForm.stops}
                onChange={(stops) => setEditForm({ ...editForm, stops })}
              />

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem", marginBottom: "1.25rem" }}>
                <div>
                  <label style={{ display: "block", fontSize: "0.75rem", fontWeight: "600", color: "#78716c", textTransform: "uppercase", letterSpacing: "0.04em", marginBottom: "0.375rem" }}>
                    Semester Fee (PKR) *
                  </label>
                  <input
                    type="number"
                    min={1000}
                    value={editForm.fee_amount}
                    onChange={(e) => setEditForm({ ...editForm, fee_amount: e.target.value })}
                    style={{
                      width: "100%",
                      padding: "0.625rem 0.75rem",
                      borderRadius: "0.5rem",
                      border: "1px solid #ebe5dc",
                      backgroundColor: "#faf8f5",
                      fontSize: "0.875rem",
                      color: "#1c1917",
                      boxSizing: "border-box",
                      outline: "none",
                      transition: "all 0.15s ease",
                    }}
                    onFocus={(e) => {
                      e.target.style.backgroundColor = "#ffffff";
                      e.target.style.borderColor = "#ea580c";
                      e.target.style.boxShadow = "0 0 0 3px rgba(234, 88, 12, 0.1)";
                    }}
                    onBlur={(e) => {
                      e.target.style.backgroundColor = "#faf8f5";
                      e.target.style.borderColor = "#ebe5dc";
                      e.target.style.boxShadow = "none";
                    }}
                  />
                </div>

                <div>
                  <label style={{ display: "block", fontSize: "0.75rem", fontWeight: "600", color: "#78716c", textTransform: "uppercase", letterSpacing: "0.04em", marginBottom: "0.375rem" }}>
                    Capacity (Seats) *
                  </label>
                  <input
                    type="number"
                    min={editingRoute.seats_taken || 1}
                    max={120}
                    value={editForm.seats_total}
                    onChange={(e) => setEditForm({ ...editForm, seats_total: e.target.value })}
                    style={{
                      width: "100%",
                      padding: "0.625rem 0.75rem",
                      borderRadius: "0.5rem",
                      border: "1px solid #ebe5dc",
                      backgroundColor: "#faf8f5",
                      fontSize: "0.875rem",
                      color: "#1c1917",
                      boxSizing: "border-box",
                      outline: "none",
                      transition: "all 0.15s ease",
                    }}
                    onFocus={(e) => {
                      e.target.style.backgroundColor = "#ffffff";
                      e.target.style.borderColor = "#ea580c";
                      e.target.style.boxShadow = "0 0 0 3px rgba(234, 88, 12, 0.1)";
                    }}
                    onBlur={(e) => {
                      e.target.style.backgroundColor = "#faf8f5";
                      e.target.style.borderColor = "#ebe5dc";
                      e.target.style.boxShadow = "none";
                    }}
                  />
                  <span style={{ fontSize: "0.6875rem", color: "#78716c", display: "block", marginTop: "0.25rem" }}>
                    Min allowable: {editingRoute.seats_taken || 0} seats (currently booked)
                  </span>
                </div>
              </div>

              {/* Active Toggle Switch in Form */}
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  padding: "0.875rem 1rem",
                  backgroundColor: "#faf8f5",
                  borderRadius: "0.625rem",
                  border: "1px solid #ebe5dc",
                  marginBottom: "1.5rem",
                }}
              >
                <div>
                  <strong style={{ fontSize: "0.8125rem", color: "#1c1917", display: "block" }}>
                    Route Operational Status
                  </strong>
                  <span style={{ fontSize: "0.75rem", color: "#78716c" }}>
                    Inactive routes are hidden from student enrollment dropdowns.
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setEditForm({ ...editForm, is_active: !editForm.is_active })}
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "0.35rem",
                    padding: "0.35rem 0.75rem",
                    borderRadius: "9999px",
                    border: `1px solid ${editForm.is_active ? "#bbf7d0" : "#ebe5dc"}`,
                    backgroundColor: editForm.is_active ? "#f0fdf4" : "#ffffff",
                    color: editForm.is_active ? "#15803d" : "#78716c",
                    fontSize: "0.75rem",
                    fontWeight: "600",
                    cursor: "pointer",
                    transition: "all 0.15s ease",
                  }}
                >
                  <span
                    style={{
                      width: "6px",
                      height: "6px",
                      borderRadius: "50%",
                      backgroundColor: editForm.is_active ? "#10b981" : "#a8a29e",
                    }}
                  />
                  <span>{editForm.is_active ? "✓ Active Route" : "✕ Inactive"}</span>
                </button>
              </div>

              <div style={{ display: "flex", justifyContent: "flex-end", gap: "0.75rem" }}>
                <button
                  type="button"
                  onClick={() => setIsEditModalOpen(false)}
                  style={{
                    padding: "0.5rem 1rem",
                    border: "1px solid #ebe5dc",
                    backgroundColor: "#ffffff",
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
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  style={{
                    padding: "0.5rem 1.25rem",
                    backgroundColor: "#c2410c",
                    color: "#ffffff",
                    border: "none",
                    borderRadius: "0.5rem",
                    fontSize: "0.8125rem",
                    fontWeight: "700",
                    cursor: "pointer",
                    boxShadow: "0 2px 6px rgba(194, 65, 12, 0.25)",
                    transition: "background 0.15s ease",
                  }}
                  onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = "#9a3412")}
                  onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = "#c2410c")}
                >
                  {submitting ? "Saving Changes..." : "Save Route Changes"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* =========================================================================
          Route Passenger Roster Modal (Warm Orange & Peach Theme)
      ========================================================================= */}
      {isRosterModalOpen && rosterRoute && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            backgroundColor: "rgba(15, 23, 42, 0.6)",
            backdropFilter: "blur(3px)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 1200,
            padding: "1rem",
          }}
        >
          <div
            style={{
              backgroundColor: "#ffffff",
              borderRadius: "1rem",
              width: "100%",
              maxWidth: "880px",
              maxHeight: "85vh",
              display: "flex",
              flexDirection: "column",
              boxShadow: "0 20px 25px -5px rgba(0, 0, 0, 0.2)",
              overflow: "hidden",
              border: "1px solid #ebe5dc",
            }}
          >
            {/* Modal Header with Occupancy Bar */}
            <div
              style={{
                padding: "1.25rem 1.5rem",
                backgroundColor: "#fffaf5",
                borderBottom: "1px solid #fed7aa",
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: "0.625rem" }}>
                <div
                  style={{
                    backgroundColor: "#ffedd5",
                    color: "#ea580c",
                    padding: "0.5rem",
                    borderRadius: "0.625rem",
                    border: "1px solid #fed7aa",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <Bus size={18} />
                </div>
                <div>
                  <h3 style={{ margin: 0, fontSize: "1.0625rem", fontWeight: "700", color: "#1c1917" }}>
                    {formatRouteTitle(rosterRoute)} — Passenger Roster
                  </h3>
                  <p style={{ margin: "0.2rem 0 0 0", fontSize: "0.75rem", color: "#78716c" }}>
                    Semester Enrollment List • {rosterRoute.seats_taken || 0} confirmed passengers of {rosterRoute.seats_total || 55} total capacity
                  </p>
                </div>
              </div>

              <button
                onClick={() => setIsRosterModalOpen(false)}
                style={{
                  background: "transparent",
                  border: "none",
                  color: "#78716c",
                  cursor: "pointer",
                  padding: "0.25rem",
                  borderRadius: "0.375rem",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  transition: "color 0.15s ease",
                }}
                onMouseEnter={(e) => (e.currentTarget.style.color = "#1c1917")}
                onMouseLeave={(e) => (e.currentTarget.style.color = "#78716c")}
              >
                <X size={20} />
              </button>
            </div>

            {/* Occupancy Sub-header Bar */}
            <div style={{ padding: "0.875rem 1.5rem", backgroundColor: "#faf8f5", borderBottom: "1px solid #ebe5dc" }}>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.75rem", marginBottom: "0.375rem" }}>
                <span style={{ fontWeight: "600", color: "#78716c", textTransform: "uppercase", letterSpacing: "0.04em" }}>
                  Bus Capacity Utilization: {rosterRoute.seats_taken || 0} / {rosterRoute.seats_total || 55} seats booked
                </span>
                <span style={{ fontWeight: "700", color: "#c2410c" }}>
                  {Math.round(((rosterRoute.seats_taken || 0) / (rosterRoute.seats_total || 55)) * 100)}% Occupied
                </span>
              </div>
              <div style={{ width: "100%", height: "6px", backgroundColor: "#ffffff", border: "1px solid #ebe5dc", borderRadius: "9999px", overflow: "hidden" }}>
                <div
                  style={{
                    width: `${Math.min(100, Math.round(((rosterRoute.seats_taken || 0) / (rosterRoute.seats_total || 55)) * 100))}%`,
                    height: "100%",
                    backgroundColor: "#ea580c",
                    borderRadius: "9999px",
                  }}
                />
              </div>
            </div>

            {/* Students Table */}
            <div style={{ flex: 1, overflowY: "auto", padding: "1.25rem 1.5rem" }}>
              {loadingRoster ? (
                <div style={{ padding: "3rem", textAlign: "center", color: "#78716c" }}>
                  <RefreshCw size={24} className="spin" style={{ margin: "0 auto 0.5rem auto", display: "block", color: "#c2410c" }} />
                  <span style={{ fontSize: "0.875rem", fontWeight: "600" }}>Loading route passenger list...</span>
                </div>
              ) : rosterStudents.length === 0 ? (
                <div style={{ padding: "3rem 1rem", textAlign: "center", color: "#78716c" }}>
                  <div
                    style={{
                      width: "48px",
                      height: "48px",
                      borderRadius: "0.75rem",
                      backgroundColor: "#ffedd5",
                      color: "#ea580c",
                      border: "1px solid #fed7aa",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      margin: "0 auto 0.75rem auto",
                    }}
                  >
                    <Users size={24} />
                  </div>
                  <h4 style={{ margin: "0 0 0.25rem 0", color: "#1c1917", fontSize: "1rem", fontWeight: "700" }}>
                    No Students Registered Yet
                  </h4>
                  <p style={{ margin: 0, fontSize: "0.8125rem", color: "#78716c" }}>
                    There are currently zero student registrations booked on Route {rosterRoute.id}.
                  </p>
                </div>
              ) : (
                <div style={{ border: "1px solid #ebe5dc", borderRadius: "0.75rem", overflow: "hidden" }}>
                  <table style={{ width: "100%", borderCollapse: "collapse", textAlign: "left", fontSize: "0.8125rem" }}>
                    <thead>
                      <tr style={{ backgroundColor: "#faf8f5", borderBottom: "1px solid #ebe5dc", color: "#78716c", fontSize: "0.75rem", textTransform: "uppercase", letterSpacing: "0.04em" }}>
                        <th style={{ padding: "0.625rem 1rem" }}>Student</th>
                        <th style={{ padding: "0.625rem 1rem" }}>Category</th>
                        <th style={{ padding: "0.625rem 1rem" }}>Trip Type</th>
                        <th style={{ padding: "0.625rem 1rem" }}>Enrollment Date</th>
                        <th style={{ padding: "0.625rem 1rem", textAlign: "right" }}>Fee Verification Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {rosterStudents.map((s) => (
                        <tr
                          key={s.registration_id}
                          style={{ borderBottom: "1px solid #f5f0e8", transition: "background 0.15s ease" }}
                          onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = "#faf8f5")}
                          onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = "transparent")}
                        >
                          <td style={{ padding: "0.75rem 1rem" }}>
                            <div style={{ fontWeight: "700", color: "#1c1917" }}>{s.student_name}</div>
                            <div style={{ fontSize: "0.6875rem", color: "#78716c" }}>{s.student_reg_no || "N/A"}</div>
                          </td>
                          <td style={{ padding: "0.75rem 1rem" }}>
                            <span
                              style={{
                                display: "inline-flex",
                                alignItems: "center",
                                padding: "0.2rem 0.5rem",
                                borderRadius: "9999px",
                                fontSize: "0.75rem",
                                fontWeight: "600",
                                backgroundColor: s.student_type === "hostelite" ? "#ffedd5" : "#f0fdf4",
                                color: s.student_type === "hostelite" ? "#c2410c" : "#15803d",
                                border: `1px solid ${s.student_type === "hostelite" ? "#fed7aa" : "#bbf7d0"}`,
                              }}
                            >
                              {s.student_type === "hostelite" ? "Hostelite" : "Day Scholar"}
                            </span>
                          </td>
                          <td style={{ padding: "0.75rem 1rem", textTransform: "capitalize", color: "#57534e", fontWeight: "600" }}>
                            {s.trip_type ? s.trip_type.replace("_", " ") : "Two Way"}
                          </td>
                          <td style={{ padding: "0.75rem 1rem", color: "#78716c" }}>
                            {new Date(s.registered_at).toLocaleDateString([], { month: "short", day: "numeric", year: "numeric" })}
                          </td>
                          <td style={{ padding: "0.75rem 1rem", textAlign: "right" }}>
                            <StatusBadge status={s.fee_status} />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div style={{ padding: "0.875rem 1.5rem", borderTop: "1px solid #ebe5dc", backgroundColor: "#faf8f5", display: "flex", justifyContent: "flex-end" }}>
              <button
                onClick={() => setIsRosterModalOpen(false)}
                style={{
                  padding: "0.5rem 1.25rem",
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
                Close Roster
              </button>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          Route Pickup Points & Schedule Table Modal
      ========================================================================= */}
      {isStopsModalOpen && stopsRoute && (() => {
        const parsedStops = parsePickupPoints(stopsRoute.pickup_points);
        return (
          <div
            onClick={() => setIsStopsModalOpen(false)}
            style={{
              position: "fixed",
              inset: 0,
              backgroundColor: "rgba(15, 23, 42, 0.75)",
              backdropFilter: "blur(3px)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              zIndex: 1200,
              padding: "1rem",
            }}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              style={{
                backgroundColor: "#ffffff",
                borderRadius: "1rem",
                width: "100%",
                maxWidth: "760px",
                maxHeight: "85vh",
                display: "flex",
                flexDirection: "column",
                boxShadow: "0 25px 50px -12px rgba(0, 0, 0, 0.35)",
                overflow: "hidden",
                border: "1px solid #cbd5e1",
              }}
            >
              {/* Modal Header */}
              <div
                style={{
                  padding: "1.25rem 1.5rem",
                  backgroundColor: "#1e3a8a",
                  color: "#ffffff",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                }}
              >
                <div>
                  <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                    <MapPin size={20} />
                    <h3 style={{ margin: 0, fontSize: "1.125rem", fontWeight: "700" }}>
                      {formatRouteTitle(stopsRoute)} — Pickup Points
                    </h3>
                  </div>
                  <p style={{ margin: "0.25rem 0 0 0", fontSize: "0.75rem", color: "#93c5fd" }}>
                    {parsedStops.length} scheduled stop{parsedStops.length === 1 ? "" : "s"} • Semester Fee: Rs. {Number(stopsRoute.fee_amount).toLocaleString()} • {stopsRoute.is_active ? "Active" : "Inactive"}
                  </p>
                </div>

                <button
                  onClick={() => setIsStopsModalOpen(false)}
                  style={{
                    background: "rgba(255,255,255,0.15)",
                    border: "none",
                    color: "#ffffff",
                    borderRadius: "0.375rem",
                    cursor: "pointer",
                    padding: "0.375rem",
                    display: "flex",
                  }}
                >
                  <X size={18} />
                </button>
              </div>

              {/* Stops Table */}
              <div style={{ flex: 1, overflowY: "auto", padding: "1.25rem 1.5rem" }}>
                {parsedStops.length === 0 ? (
                  <div style={{ padding: "3rem 1rem", textAlign: "center", color: "#64748b" }}>
                    <MapPin size={36} style={{ color: "#94a3b8", margin: "0 auto 0.75rem auto" }} />
                    <h4 style={{ margin: "0 0 0.25rem 0", color: "#0f172a", fontSize: "1rem" }}>
                      No Pickup Points Listed
                    </h4>
                    <p style={{ margin: 0, fontSize: "0.875rem" }}>
                      Standard scheduled stops apply. Use Edit Route to add detailed stop timings.
                    </p>
                  </div>
                ) : (
                  <div style={{ border: "1px solid #e2e8f0", borderRadius: "0.75rem", overflow: "hidden" }}>
                    <table style={{ width: "100%", borderCollapse: "collapse", textAlign: "left", fontSize: "0.8125rem" }}>
                      <thead>
                        <tr style={{ backgroundColor: "#f8fafc", borderBottom: "1px solid #e2e8f0", color: "#475569", fontSize: "0.75rem", textTransform: "uppercase", letterSpacing: "0.04em" }}>
                          <th style={{ padding: "0.75rem 1rem", width: "70px" }}>Stop #</th>
                          <th style={{ padding: "0.75rem 1rem" }}>Pickup Point / Location</th>
                          <th style={{ padding: "0.75rem 1rem", width: "150px" }}>Timing</th>
                          <th style={{ padding: "0.75rem 1rem", width: "160px", textAlign: "right" }}>Stage</th>
                        </tr>
                      </thead>
                      <tbody>
                        {parsedStops.map((stop) => {
                          const stageColors =
                            stop.stage === "Starting Point"
                              ? { bg: "#eff6ff", color: "#1d4ed8", border: "#bfdbfe" }
                              : stop.stage === "Final Destination"
                              ? { bg: "#ecfdf5", color: "#047857", border: "#a7f3d0" }
                              : { bg: "#f8fafc", color: "#475569", border: "#e2e8f0" };

                          return (
                            <tr key={stop.order} style={{ borderBottom: "1px solid #f1f5f9" }}>
                              <td style={{ padding: "0.75rem 1rem", fontWeight: "700", color: "#64748b" }}>
                                {String(stop.order).padStart(2, "0")}
                              </td>
                              <td style={{ padding: "0.75rem 1rem", fontWeight: "600", color: "#0f172a" }}>
                                {stop.location}
                              </td>
                              <td style={{ padding: "0.75rem 1rem", color: "#334155" }}>
                                {stop.time ? (
                                  <span style={{ display: "inline-flex", alignItems: "center", gap: "0.375rem", fontWeight: "600" }}>
                                    <Clock size={13} color="#2563eb" />
                                    {stop.time}
                                  </span>
                                ) : (
                                  <span style={{ color: "#94a3b8" }}>—</span>
                                )}
                              </td>
                              <td style={{ padding: "0.75rem 1rem", textAlign: "right" }}>
                                <span
                                  style={{
                                    display: "inline-block",
                                    padding: "0.2rem 0.625rem",
                                    borderRadius: "9999px",
                                    fontSize: "0.7rem",
                                    fontWeight: "700",
                                    backgroundColor: stageColors.bg,
                                    color: stageColors.color,
                                    border: `1px solid ${stageColors.border}`,
                                  }}
                                >
                                  {stop.stage}
                                </span>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              {/* Modal Footer */}
              <div style={{ padding: "0.875rem 1.5rem", borderTop: "1px solid #e2e8f0", backgroundColor: "#f8fafc", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <button
                  onClick={() => {
                    setIsStopsModalOpen(false);
                    openEditModal(stopsRoute);
                  }}
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "0.375rem",
                    padding: "0.5rem 1rem",
                    backgroundColor: "#eff6ff",
                    color: "#1e40af",
                    border: "1px solid #bfdbfe",
                    borderRadius: "0.375rem",
                    fontSize: "0.8125rem",
                    fontWeight: "600",
                    cursor: "pointer",
                  }}
                >
                  <Edit2 size={13} />
                  <span>Edit Stops</span>
                </button>

                <button
                  onClick={() => setIsStopsModalOpen(false)}
                  style={{
                    padding: "0.5rem 1.25rem",
                    backgroundColor: "#ffffff",
                    border: "1px solid #cbd5e1",
                    borderRadius: "0.375rem",
                    fontSize: "0.8125rem",
                    fontWeight: "600",
                    cursor: "pointer",
                  }}
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        );
      })()}
    </Layout>
  );
};

export default AdminDashboard;
