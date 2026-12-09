/**
 * Student Route Change & Transfer Request Screen.
 * Route: /student/change-route
 * Features:
 *   - Overview of student's current assigned bus route.
 *   - Live pending request status tracker with cancellation option.
 *   - Interactive request form to select target route with live seat capacity preview.
 *   - Detailed reason submission for Transport Administrator review.
 *   - Historical audit trail of all previous route change requests with admin notes.
 */

import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRightLeft,
  Bus,
  CheckCircle,
  Clock,
  AlertCircle,
  XCircle,
  MapPin,
  Send,
  Users,
  ShieldAlert,
  ArrowRight,
  RefreshCw,
  Info,
  Calendar,
} from "lucide-react";
import Layout from "../components/Layout";
import StatusBadge from "../components/StatusBadge";
import { useAuth } from "../context/AuthContext";
import API from "../api/client";

export const StudentRouteChange = () => {
  const { user } = useAuth();
  const [fee, setFee] = useState(null);
  const [routes, setRoutes] = useState([]);
  const [myRequests, setMyRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Form State
  const [selectedRouteId, setSelectedRouteId] = useState("");
  const [reason, setReason] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  const fetchData = async () => {
    try {
      setRefreshing(true);
      const [feeRes, routesRes, reqsRes] = await Promise.allSettled([
        API.get("/fees/my"),
        API.get("/routes"),
        API.get("/routes/change-requests/my"),
      ]);

      if (feeRes.status === "fulfilled") {
        setFee(feeRes.value.data);
      } else {
        setFee(null);
      }

      if (routesRes.status === "fulfilled") {
        setRoutes(routesRes.value.data || []);
      }

      if (reqsRes.status === "fulfilled") {
        setMyRequests(reqsRes.value.data || []);
      }
    } catch (err) {
      console.error("Failed to fetch route change data:", err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const pendingRequest = myRequests.find((r) => r.status === "pending");

  // Filter available routes (exclude current enrolled route)
  const availableRoutes = routes.filter((r) => {
    if (!fee) return true;
    return r.id !== fee.route_id;
  });

  const selectedRouteObj = routes.find((r) => String(r.id) === String(selectedRouteId));

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!selectedRouteId) {
      setErrorMsg("Please select the bus route you wish to transfer to.");
      return;
    }
    if (!reason.trim() || reason.trim().length < 5) {
      setErrorMsg("Please provide a valid explanation for why you need to switch routes (min 5 characters).");
      return;
    }

    try {
      setSubmitting(true);
      setErrorMsg("");
      setSuccessMsg("");

      await API.post("/routes/change-requests", {
        requested_route_id: Number(selectedRouteId),
        reason: reason.trim(),
      });

      setSuccessMsg("Route transfer request submitted successfully to Transport Administration.");
      setReason("");
      setSelectedRouteId("");
      fetchData();
    } catch (err) {
      console.error("Failed to submit route change request:", err);
      const detail = err.response?.data?.detail || "Failed to submit request. Please try again.";
      setErrorMsg(detail);
    } finally {
      setSubmitting(false);
    }
  };

  const handleCancelRequest = async (requestId) => {
    if (!window.confirm("Are you sure you want to cancel your pending route transfer request?")) {
      return;
    }
    try {
      await API.delete(`/routes/change-requests/${requestId}`);
      fetchData();
    } catch (err) {
      console.error("Failed to cancel request:", err);
      alert(err.response?.data?.detail || "Could not cancel request.");
    }
  };

  return (
    <Layout>
        <div style={{ maxWidth: "1280px", margin: "0 auto", padding: "1.5rem" }}>
          {/* =====================================================================
            1. Header Section
        ===================================================================== */}
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "flex-start",
              flexWrap: "wrap",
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
                  <ArrowRightLeft size={22} />
                </div>
                <div>
                  <h1 style={{ margin: 0, fontSize: "1.5rem", fontWeight: "700", color: "#1c1917", letterSpacing: "-0.01em", lineHeight: "1.25" }}>
                    Route Change Request
                  </h1>
                </div>
              </div>
            </div>

            <button
              onClick={fetchData}
              title="Refresh route data"
              disabled={refreshing}
              style={{
                display: "flex",
                alignItems: "center",
                gap: "0.375rem",
                padding: "0.5rem 0.875rem",
                backgroundColor: "#ffffff",
                border: "1px solid #ebe5dc",
                borderRadius: "0.5rem",
                color: "#57534e",
                fontSize: "0.8125rem",
                fontWeight: "600",
                cursor: refreshing ? "not-allowed" : "pointer",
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
              <RefreshCw size={14} className={refreshing ? "spin" : ""} />
              <span>Refresh</span>
            </button>
          </div>

          {/* =====================================================================
            CASE A: Student Not Enrolled in Any Route
        ===================================================================== */}
          {!fee && !loading && (
            <div
              style={{
                backgroundColor: "#ffffff",
                borderRadius: "1rem",
                border: "1px solid #ebe5dc",
                padding: "3rem 2rem",
                textAlign: "center",
                boxShadow: "0 2px 8px rgba(120, 80, 40, 0.03)",
              }}
            >
              <div
                style={{
                  width: "56px",
                  height: "56px",
                  borderRadius: "1rem",
                  backgroundColor: "#ffedd5",
                  color: "#ea580c",
                  border: "1px solid #fed7aa",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  margin: "0 auto 1.25rem auto",
                  boxShadow: "0 2px 8px rgba(234, 88, 12, 0.1)",
                }}
              >
                <AlertCircle size={28} />
              </div>
              <h3 style={{ margin: "0 0 0.5rem 0", fontSize: "1.25rem", fontWeight: "700", color: "#1c1917" }}>
                No Active Bus Enrollment Found
              </h3>
              <p style={{ margin: "0 auto 1.5rem auto", color: "#78716c", maxWidth: "440px", fontSize: "0.875rem", lineHeight: "1.5" }}>
                You must be registered in a campus bus route before you can request a transfer. Browse our routes to pick your initial route.
              </p>
              <Link
                to="/student/routes"
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "0.5rem",
                  padding: "0.75rem 1.5rem",
                  backgroundColor: "#c2410c",
                  color: "#ffffff",
                  textDecoration: "none",
                  borderRadius: "0.5rem",
                  fontWeight: "700",
                  fontSize: "0.875rem",
                  boxShadow: "0 2px 6px rgba(194, 65, 12, 0.25)",
                }}
              >
                <Bus size={18} />
                <span>Browse Campus Bus Routes</span>
              </Link>
            </div>
          )}

          {/* =====================================================================
            CASE B: Student Enrolled (Active Route Available)
        ===================================================================== */}
          {fee && (
            <>
              {/* Top Grid: Current Route Overview */}
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))",
                  gap: "1.25rem",
                  marginBottom: "1.75rem",
                }}
              >
                {/* Current Route Card */}
                <div
                  style={{
                    backgroundColor: "#ffffff",
                    borderRadius: "0.875rem",
                    border: "1px solid #ebe5dc",
                    padding: "1.25rem 1.5rem",
                    boxShadow: "0 2px 8px rgba(120, 80, 40, 0.03)",
                    display: "flex",
                    flexDirection: "column",
                    justifyContent: "space-between",
                  }}
                >
                  <div>
                    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "0.875rem" }}>
                      <span style={{ fontSize: "0.75rem", fontWeight: "600", color: "#78716c", textTransform: "uppercase", letterSpacing: "0.04em" }}>
                        Your Current Bus Route
                      </span>
                      <span
                        style={{
                          display: "inline-flex",
                          alignItems: "center",
                          gap: "0.25rem",
                          padding: "0.2rem 0.6rem",
                          backgroundColor: "#f0fdf4",
                          color: "#15803d",
                          borderRadius: "9999px",
                          fontSize: "0.75rem",
                          fontWeight: "600",
                          border: "1px solid #bbf7d0",
                        }}
                      >
                        <CheckCircle size={13} />
                        <span>Active Pass</span>
                      </span>
                    </div>

                    <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
                      {/* Reference-Themed Soft Peach & Orange Logo Badge */}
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
                        <Bus size={20} />
                      </div>
                      <div>
                        <h3 style={{ margin: 0, fontSize: "1.0625rem", fontWeight: "700", color: "#1c1917", lineHeight: "1.3" }}>
                          {fee.route_name || "Assigned Bus Route"}
                        </h3>
                        <span style={{ fontSize: "0.8125rem", color: "#78716c" }}>
                          {fee.trip_type === "one_way" ? "One-Way Commute" : "Two-Way Full Semester Commute"} • {fee.semester || "Fall 2026"}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Policy Bounding Notice Card */}
                <div
                  style={{
                    backgroundColor: "#ffffff",
                    borderRadius: "0.875rem",
                    border: "1px solid #ebe5dc",
                    padding: "1.25rem 1.5rem",
                    boxShadow: "0 2px 8px rgba(120, 80, 40, 0.03)",
                    display: "flex",
                    flexDirection: "column",
                    justifyContent: "space-between",
                  }}
                >
                  <div>
                    <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", marginBottom: "0.75rem" }}>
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
                        <Info size={16} />
                      </div>
                      <h4 style={{ margin: 0, fontSize: "0.9375rem", fontWeight: "700", color: "#1c1917" }}>
                        Single-Route Enrollment Policy
                      </h4>
                    </div>
                    <p style={{ margin: 0, fontSize: "0.8125rem", color: "#57534e", lineHeight: "1.5" }}>
                      FAST-NUCES strictly restricts students to one bus seat at a time. Once submitted, your transfer request is routed to the Transport Office for seat capacity verification.
                    </p>
                  </div>
                </div>
              </div>

              {/* =================================================================
                2. Active Pending Request Banner (if any)
            ================================================================= */}
              {pendingRequest && (
                <div
                  style={{
                    backgroundColor: "#fffaf5",
                    border: "1px solid #fed7aa",
                    borderLeft: "4px solid #ea580c",
                    borderRadius: "0.875rem",
                    padding: "1.25rem 1.5rem",
                    marginBottom: "1.75rem",
                    boxShadow: "0 2px 8px rgba(234, 88, 12, 0.06)",
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "1rem", flexWrap: "wrap" }}>
                    <div style={{ display: "flex", gap: "0.875rem", alignItems: "flex-start" }}>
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
                        <Clock size={20} />
                      </div>
                      <div>
                        <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", marginBottom: "0.25rem" }}>
                          <span
                            style={{
                              padding: "0.2rem 0.6rem",
                              backgroundColor: "#ffedd5",
                              color: "#c2410c",
                              borderRadius: "9999px",
                              fontSize: "0.75rem",
                              fontWeight: "600",
                              textTransform: "uppercase",
                              letterSpacing: "0.04em",
                              border: "1px solid #fed7aa",
                            }}
                          >
                            Transfer Request Under Review
                          </span>
                          <span style={{ fontSize: "0.8125rem", color: "#78716c" }}>
                            Submitted {new Date(pendingRequest.created_at).toLocaleDateString([], { month: "short", day: "numeric", year: "numeric" })}
                          </span>
                        </div>
                        <h4 style={{ margin: "0.35rem 0", fontSize: "1.0625rem", fontWeight: "700", color: "#1c1917" }}>
                          Requested Switch to: <span style={{ color: "#c2410c" }}>{pendingRequest.requested_route_name}</span>
                        </h4>
                        <p style={{ margin: "0 0 0.5rem 0", fontSize: "0.8125rem", color: "#9a3412", fontStyle: "italic" }}>
                          "{pendingRequest.reason}"
                        </p>
                        <p style={{ margin: 0, fontSize: "0.8125rem", color: "#78716c", lineHeight: "1.4" }}>
                          The Transport Administrator will review seat availability on this route. You will receive an in-app alert upon approval.
                        </p>
                      </div>
                    </div>

                    <button
                      onClick={() => handleCancelRequest(pendingRequest.id)}
                      style={{
                        padding: "0.45rem 0.85rem",
                        backgroundColor: "#ffffff",
                        border: "1px solid #fed7aa",
                        borderRadius: "0.5rem",
                        color: "#c2410c",
                        fontSize: "0.8125rem",
                        fontWeight: "700",
                        cursor: "pointer",
                        transition: "all 0.15s ease",
                        boxShadow: "0 1px 3px rgba(120, 80, 40, 0.04)",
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
                      Withdraw Request
                    </button>
                  </div>
                </div>
              )}

              {/* =================================================================
                3. Route Transfer Form (Only shown when no pending request)
            ================================================================= */}
              {!pendingRequest && (
                <div
                  style={{
                    backgroundColor: "#ffffff",
                    borderRadius: "0.875rem",
                    border: "1px solid #ebe5dc",
                    padding: "1.5rem",
                    marginBottom: "1.75rem",
                    boxShadow: "0 2px 8px rgba(120, 80, 40, 0.03)",
                  }}
                >
                  <div style={{ marginBottom: "1.25rem" }}>
                    <h3 style={{ margin: "0 0 0.25rem 0", fontSize: "1.125rem", fontWeight: "700", color: "#1c1917" }}>
                      Request Route Transfer
                    </h3>
                    <p style={{ margin: 0, color: "#78716c", fontSize: "0.875rem" }}>
                      Select your desired destination route and state your reason for relocating or switching.
                    </p>
                  </div>

                  {errorMsg && (
                    <div
                      style={{
                        padding: "0.75rem 1rem",
                        backgroundColor: "#fff7ed",
                        border: "1px solid #fed7aa",
                        borderRadius: "0.5rem",
                        color: "#c2410c",
                        fontSize: "0.875rem",
                        marginBottom: "1.25rem",
                      }}
                    >
                      {errorMsg}
                    </div>
                  )}

                  {successMsg && (
                    <div
                      style={{
                        padding: "0.75rem 1rem",
                        backgroundColor: "#f0fdf4",
                        border: "1px solid #bbf7d0",
                        borderRadius: "0.5rem",
                        color: "#15803d",
                        fontSize: "0.875rem",
                        marginBottom: "1.25rem",
                      }}
                    >
                      {successMsg}
                    </div>
                  )}

                  <form onSubmit={handleSubmit}>
                    {/* Select Target Route */}
                    <div style={{ marginBottom: "1.25rem" }}>
                      <label
                        htmlFor="target-route-select"
                        style={{
                          display: "block",
                          marginBottom: "0.35rem",
                          fontSize: "0.75rem",
                          fontWeight: "600",
                          color: "#78716c",
                          textTransform: "uppercase",
                          letterSpacing: "0.04em",
                        }}
                      >
                        Desired Bus Route *
                      </label>
                      <select
                        id="target-route-select"
                        value={selectedRouteId}
                        onChange={(e) => setSelectedRouteId(e.target.value)}
                        required
                        style={{
                          width: "100%",
                          padding: "0.625rem 0.875rem",
                          backgroundColor: "#faf8f5",
                          border: "1px solid #ebe5dc",
                          borderRadius: "0.5rem",
                          fontSize: "0.875rem",
                          color: "#1c1917",
                          outline: "none",
                        }}
                      >
                        <option value="">-- Choose destination route --</option>
                        {availableRoutes.map((r) => {
                          const availableSeats = Math.max(0, r.seats_total - (r.seats_taken || 0));
                          return (
                            <option key={r.id} value={r.id} disabled={availableSeats <= 0}>
                              {r.name} {availableSeats > 0 ? `(${availableSeats} seats available)` : `(Route Full)`}
                            </option>
                          );
                        })}
                      </select>
                    </div>

                    {/* Route Preview Card when selected */}
                    {selectedRouteObj && (
                      <div
                        style={{
                          backgroundColor: "#faf8f5",
                          borderRadius: "0.625rem",
                          padding: "0.75rem 1rem",
                          marginBottom: "1.25rem",
                          border: "1px solid #ebe5dc",
                        }}
                      >
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.35rem" }}>
                          <span style={{ fontSize: "0.9375rem", fontWeight: "700", color: "#1c1917" }}>
                            {selectedRouteObj.name}
                          </span>
                          <span style={{ fontSize: "0.8125rem", fontWeight: "600", color: "#15803d" }}>
                            Rs. {Number(selectedRouteObj.fee_amount).toLocaleString()} / semester
                          </span>
                        </div>
                        <div style={{ fontSize: "0.8125rem", color: "#57534e", lineHeight: "1.4" }}>
                          <strong>Stops:</strong> {selectedRouteObj.pickup_points || "Standard campus stops"}
                        </div>
                        <div style={{ fontSize: "0.8125rem", color: "#57534e", marginTop: "0.25rem" }}>
                          <strong>Seat Availability:</strong> {selectedRouteObj.seats_total - (selectedRouteObj.seats_taken || 0)} / {selectedRouteObj.seats_total} seats remaining
                        </div>
                      </div>
                    )}

                    {/* Reason Textarea */}
                    <div style={{ marginBottom: "1.5rem" }}>
                      <label
                        htmlFor="reason-input"
                        style={{
                          display: "block",
                          marginBottom: "0.35rem",
                          fontSize: "0.75rem",
                          fontWeight: "600",
                          color: "#78716c",
                          textTransform: "uppercase",
                          letterSpacing: "0.04em",
                        }}
                      >
                        Reason for Route Change *
                      </label>
                      <textarea
                        id="reason-input"
                        value={reason}
                        onChange={(e) => setReason(e.target.value)}
                        placeholder="Explain why you need to switch routes (e.g. Relocated residence to West Canal Road, change in class schedule, shifted hostel)..."
                        rows={3}
                        required
                        style={{
                          width: "100%",
                          padding: "0.625rem 0.875rem",
                          backgroundColor: "#faf8f5",
                          border: "1px solid #ebe5dc",
                          borderRadius: "0.5rem",
                          fontSize: "0.875rem",
                          color: "#1c1917",
                          outline: "none",
                          fontFamily: "inherit",
                          resize: "vertical",
                        }}
                      />
                      <span style={{ fontSize: "0.75rem", color: "#78716c", marginTop: "0.25rem", display: "block" }}>
                        Clear, valid reasons help Transport Administration expedite approvals.
                      </span>
                    </div>

                    {/* Submit Button */}
                    <button
                      type="submit"
                      disabled={submitting}
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        gap: "0.5rem",
                        padding: "0.625rem 1.5rem",
                        backgroundColor: "#c2410c",
                        color: "#ffffff",
                        border: "none",
                        borderRadius: "0.5rem",
                        fontSize: "0.875rem",
                        fontWeight: "700",
                        cursor: submitting ? "not-allowed" : "pointer",
                        boxShadow: "0 2px 6px rgba(194, 65, 12, 0.25)",
                        transition: "background 0.15s ease",
                      }}
                      onMouseEnter={(e) => {
                        if (!submitting) e.currentTarget.style.backgroundColor = "#9a3412";
                      }}
                      onMouseLeave={(e) => {
                        if (!submitting) e.currentTarget.style.backgroundColor = "#c2410c";
                      }}
                    >
                      <Send size={15} />
                      <span>{submitting ? "Submitting Request..." : "Submit Route Transfer Request"}</span>
                    </button>
                  </form>
                </div>
              )}

              {/* =================================================================
                4. Request History Ledger
            ================================================================= */}
              <div
                style={{
                  backgroundColor: "#ffffff",
                  borderRadius: "0.875rem",
                  border: "1px solid #ebe5dc",
                  padding: "1.5rem",
                  boxShadow: "0 2px 8px rgba(120, 80, 40, 0.03)",
                }}
              >
                <div style={{ marginBottom: "1.25rem" }}>
                  <h3 style={{ margin: "0 0 0.25rem 0", fontSize: "1.125rem", fontWeight: "700", color: "#1c1917" }}>
                    Your Route Change History
                  </h3>
                  <p style={{ margin: 0, color: "#78716c", fontSize: "0.8125rem" }}>
                    Audit log of all route transfer requests submitted for your student account.
                  </p>
                </div>

                {myRequests.length === 0 ? (
                  <div style={{ textAlign: "center", padding: "2rem 1rem", color: "#78716c", fontSize: "0.875rem" }}>
                    No previous route transfer requests recorded.
                  </div>
                ) : (
                  <div style={{ overflowX: "auto" }}>
                    <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.8125rem" }}>
                      <thead>
                        <tr style={{ borderBottom: "1px solid #ebe5dc", textAlign: "left", color: "#78716c" }}>
                          <th style={{ padding: "0.75rem 1rem", fontSize: "0.75rem", fontWeight: "600", textTransform: "uppercase", letterSpacing: "0.04em" }}>Requested Route</th>
                          <th style={{ padding: "0.75rem 1rem", fontSize: "0.75rem", fontWeight: "600", textTransform: "uppercase", letterSpacing: "0.04em" }}>Submission Date</th>
                          <th style={{ padding: "0.75rem 1rem", fontSize: "0.75rem", fontWeight: "600", textTransform: "uppercase", letterSpacing: "0.04em" }}>Reason</th>
                          <th style={{ padding: "0.75rem 1rem", fontSize: "0.75rem", fontWeight: "600", textTransform: "uppercase", letterSpacing: "0.04em" }}>Status</th>
                          <th style={{ padding: "0.75rem 1rem", fontSize: "0.75rem", fontWeight: "600", textTransform: "uppercase", letterSpacing: "0.04em" }}>Admin Remarks</th>
                        </tr>
                      </thead>
                      <tbody>
                        {myRequests.map((req) => (
                          <tr key={req.id} style={{ borderBottom: "1px solid #f5f0e8" }}>
                            <td style={{ padding: "0.875rem 1rem", fontWeight: "600", color: "#1c1917" }}>
                              {req.requested_route_name}
                            </td>
                            <td style={{ padding: "0.875rem 1rem", color: "#78716c" }}>
                              {new Date(req.created_at).toLocaleDateString([], { month: "short", day: "numeric", year: "numeric" })}
                            </td>
                            <td style={{ padding: "0.875rem 1rem", color: "#57534e", maxWidth: "260px" }}>
                              {req.reason}
                            </td>
                            <td style={{ padding: "0.875rem 1rem" }}>
                              <span
                                style={{
                                  display: "inline-flex",
                                  alignItems: "center",
                                  gap: "0.3rem",
                                  padding: "0.2rem 0.6rem",
                                  borderRadius: "9999px",
                                  fontSize: "0.75rem",
                                  fontWeight: "600",
                                  textTransform: "capitalize",
                                  backgroundColor:
                                    req.status === "approved"
                                      ? "#f0fdf4"
                                      : req.status === "rejected"
                                        ? "#fff7ed"
                                        : req.status === "cancelled"
                                          ? "#faf8f5"
                                          : "#fffbeb",
                                  color:
                                    req.status === "approved"
                                      ? "#15803d"
                                      : req.status === "rejected"
                                        ? "#c2410c"
                                        : req.status === "cancelled"
                                          ? "#78716c"
                                          : "#b45309",
                                  border:
                                    req.status === "approved"
                                      ? "1px solid #bbf7d0"
                                      : req.status === "rejected"
                                        ? "1px solid #fed7aa"
                                        : "1px solid #ebe5dc",
                                }}
                              >
                                {req.status === "approved" && <CheckCircle size={12} />}
                                {req.status === "rejected" && <XCircle size={12} />}
                                {req.status === "pending" && <Clock size={12} />}
                                {req.status}
                              </span>
                            </td>
                            <td style={{ padding: "0.875rem 1rem", color: "#57534e", fontSize: "0.8125rem" }}>
                              {req.admin_notes || "—"}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </>
          )}
        </div>
    </Layout>
  );
};

export default StudentRouteChange;

