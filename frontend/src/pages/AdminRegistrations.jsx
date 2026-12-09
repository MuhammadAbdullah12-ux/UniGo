/**
 * Transport Administration: Student Registrations Master Directory.
 * Route: /admin/registrations
 * Features:
 *   - Master directory of all university bus seat registrations across all 15 routes.
 *   - Overview fleet registration metrics (Total Registered, Confirmed Paid, Pending, Unpaid).
 *   - Multi-criteria filtering by student name, roll number, bus route, and fee status.
 *   - Student categorization breakdown (Day Scholar vs Hostelite).
 *   - Admin Route Transfer feature: authorizes and executes route switches for students.
 *   - Wrapped in the unified role-aware Layout component.
 */

import React, { useState, useEffect } from "react";
import {
  Users,
  Search,
  Filter,
  CheckCircle,
  Clock,
  AlertTriangle,
  RefreshCw,
  Bus,
  Calendar,
  CreditCard,
  UserCheck,
  ArrowRightLeft,
  X,
  Check,
  XCircle,
} from "lucide-react";
import Layout from "../components/Layout";
import StatusBadge from "../components/StatusBadge";
import API from "../api/client";

export const AdminRegistrations = () => {
  const [registrations, setRegistrations] = useState([]);
  const [routes, setRoutes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Filters
  const [searchQuery, setSearchQuery] = useState("");
  const [routeFilter, setRouteFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [typeFilter, setTypeFilter] = useState("all");

  // Tab Switcher ("passengers" or "requests")
  const [activeTab, setActiveTab] = useState("passengers");
  const [changeRequests, setChangeRequests] = useState([]);
  const [reqStatusFilter, setReqStatusFilter] = useState("all");

  // Route Transfer Modal State
  const [switchModalOpen, setSwitchModalOpen] = useState(false);
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [targetRouteId, setTargetRouteId] = useState("");
  const [switchSubmitting, setSwitchSubmitting] = useState(false);
  const [switchError, setSwitchError] = useState("");
  const [switchSuccess, setSwitchSuccess] = useState("");

  // Decline Modal State
  const [declineModalOpen, setDeclineModalOpen] = useState(false);
  const [selectedReqForDecline, setSelectedReqForDecline] = useState(null);
  const [declineReason, setDeclineReason] = useState("");
  const [reviewSubmitting, setReviewSubmitting] = useState(false);
  const [reviewAlert, setReviewAlert] = useState(null);

  const fetchRegistrations = async () => {
    try {
      setRefreshing(true);
      const [studentsRes, routesRes, reqsRes] = await Promise.allSettled([
        API.get("/accounts/students"),
        API.get("/routes"),
        API.get("/admin/route-change-requests"),
      ]);

      if (studentsRes.status === "fulfilled") {
        const enrolled = (studentsRes.value.data || []).filter((s) => s.route_id != null);
        setRegistrations(enrolled);
      }
      if (routesRes.status === "fulfilled") {
        setRoutes(routesRes.value.data || []);
      }
      if (reqsRes.status === "fulfilled") {
        setChangeRequests(reqsRes.value.data || []);
      }
    } catch (err) {
      console.error("Failed to load registrations master directory:", err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchRegistrations();
  }, []);

  const handleApproveRequest = async (reqItem) => {
    if (!window.confirm(`Approve route transfer for ${reqItem.student_name} to "${reqItem.requested_route_name}"?`)) {
      return;
    }
    try {
      setReviewSubmitting(true);
      const res = await API.put(`/admin/route-change-requests/${reqItem.id}/review`, {
        action: "approve",
        admin_notes: "Approved by Transport Administration",
      });
      setReviewAlert({ text: res.data.message || "Route transfer approved successfully!", type: "success" });
      await fetchRegistrations();
    } catch (err) {
      console.error("Failed to approve route change request:", err);
      alert(err.response?.data?.detail || "Could not approve route transfer.");
    } finally {
      setReviewSubmitting(false);
    }
  };

  const handleOpenDeclineModal = (reqItem) => {
    setSelectedReqForDecline(reqItem);
    setDeclineReason("");
    setDeclineModalOpen(true);
  };

  const handleConfirmDecline = async (e) => {
    e.preventDefault();
    if (!selectedReqForDecline) return;
    try {
      setReviewSubmitting(true);
      await API.put(`/admin/route-change-requests/${selectedReqForDecline.id}/review`, {
        action: "reject",
        admin_notes: declineReason.trim() || "Declined by Transport Administration due to seating constraints.",
      });
      setDeclineModalOpen(false);
      setReviewAlert({ text: "Route change request has been declined.", type: "info" });
      await fetchRegistrations();
    } catch (err) {
      console.error("Failed to decline route change request:", err);
      alert(err.response?.data?.detail || "Could not decline request.");
    } finally {
      setReviewSubmitting(false);
    }
  };

  const handleOpenSwitchModal = (student) => {
    setSelectedStudent(student);
    setSwitchError("");
    setSwitchSuccess("");

    // Default to first other available route
    const firstOther = routes.find((r) => r.id !== student.route_id && (r.seats_total - r.seats_taken) > 0);
    setTargetRouteId(firstOther ? String(firstOther.id) : "");
    setSwitchModalOpen(true);
  };

  const handleExecuteSwitch = async (e) => {
    e.preventDefault();
    if (!targetRouteId) {
      setSwitchError("Please select a target bus route for the transfer.");
      return;
    }

    try {
      setSwitchSubmitting(true);
      setSwitchError("");

      const res = await API.put(`/admin/registrations/${selectedStudent.id}/switch-route`, {
        new_route_id: Number(targetRouteId),
      });

      setSwitchSuccess(res.data.message || "Route transfer authorized successfully!");
      await fetchRegistrations();

      setTimeout(() => {
        setSwitchModalOpen(false);
      }, 1200);
    } catch (err) {
      console.error("Route switch failed:", err);
      setSwitchError(err.response?.data?.detail || "Failed to execute route switch. Please try again.");
    } finally {
      setSwitchSubmitting(false);
    }
  };

  const filteredRegistrations = registrations.filter((r) => {
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchName = r.full_name?.toLowerCase().includes(q);
      const matchReg = r.reg_no?.toLowerCase().includes(q);
      const matchEmail = r.email?.toLowerCase().includes(q);
      const matchRoute = r.route_name?.toLowerCase().includes(q);
      if (!matchName && !matchReg && !matchEmail && !matchRoute) {
        return false;
      }
    }

    if (routeFilter !== "all" && String(r.route_id) !== String(routeFilter)) {
      return false;
    }

    if (statusFilter !== "all" && r.fee_status !== statusFilter) {
      return false;
    }

    if (typeFilter !== "all" && r.student_type?.toLowerCase() !== typeFilter) {
      return false;
    }

    return true;
  });

  const totalRegistered = registrations.length;
  const paidConfirmed = registrations.filter((r) => r.fee_status === "paid").length;
  const pendingCount = registrations.filter((r) => r.fee_status === "pending").length;
  const unpaidCount = registrations.filter((r) => r.fee_status === "unpaid" || r.fee_status === "rejected").length;
  const pendingRequestsCount = changeRequests.filter((r) => r.status === "pending").length;

  const filteredRequests = changeRequests.filter((req) => {
    if (reqStatusFilter !== "all" && req.status !== reqStatusFilter) return false;
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    const nameMatch = req.student_name?.toLowerCase().includes(q);
    const regMatch = req.student_reg_no?.toLowerCase().includes(q);
    const fromMatch = req.current_route_name?.toLowerCase().includes(q);
    const toMatch = req.requested_route_name?.toLowerCase().includes(q);
    return nameMatch || regMatch || fromMatch || toMatch;
  });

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
                <Users size={22} />
              </div>
              <div>
                <h1 style={{ margin: 0, fontSize: "1.5rem", fontWeight: "700", color: "#1c1917", letterSpacing: "-0.01em", lineHeight: "1.25" }}>
                  Student (Dayscholars/Hostellites) Registrations
                </h1>
              </div>
            </div>
          </div>

          <button
            onClick={fetchRegistrations}
            disabled={refreshing}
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
            <RefreshCw size={14} style={{ animation: refreshing ? "spin 1s linear infinite" : "none" }} />
            <span>Refresh Roster</span>
          </button>
        </div>

        {/* =====================================================================
            2. Fleet Registration Metrics
        ===================================================================== */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
            gap: "1rem",
            marginBottom: "1.5rem",
          }}
        >
          <div
            style={{
              backgroundColor: "#ffffff",
              borderRadius: "0.875rem",
              padding: "1.25rem 1.5rem",
              border: "1px solid #ebe5dc",
              boxShadow: "0 2px 8px rgba(120, 80, 40, 0.03)",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "0.625rem" }}>
              <span style={{ fontSize: "0.75rem", fontWeight: "600", color: "#78716c", textTransform: "uppercase", letterSpacing: "0.04em" }}>
                Total Registered Passengers
              </span>
              <div style={{ backgroundColor: "#ffedd5", color: "#ea580c", border: "1px solid #fed7aa", padding: "0.45rem", borderRadius: "0.625rem" }}>
                <Bus size={18} />
              </div>
            </div>
            <div style={{ fontSize: "1.5rem", fontWeight: "700", color: "#1c1917" }}>
              {totalRegistered} Seats
            </div>
            <span style={{ fontSize: "0.8125rem", color: "#78716c" }}>Allocated across university fleet</span>
          </div>

          <div
            style={{
              backgroundColor: "#ffffff",
              borderRadius: "0.875rem",
              padding: "1.25rem 1.5rem",
              border: "1px solid #ebe5dc",
              boxShadow: "0 2px 8px rgba(120, 80, 40, 0.03)",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "0.625rem" }}>
              <span style={{ fontSize: "0.75rem", fontWeight: "600", color: "#78716c", textTransform: "uppercase", letterSpacing: "0.04em" }}>
                Confirmed (Paid Pass)
              </span>
              <div style={{ backgroundColor: "#f0fdf4", color: "#15803d", border: "1px solid #bbf7d0", padding: "0.45rem", borderRadius: "0.625rem" }}>
                <CheckCircle size={18} />
              </div>
            </div>
            <div style={{ fontSize: "1.5rem", fontWeight: "700", color: "#15803d" }}>
              {paidConfirmed} Seats
            </div>
            <span style={{ fontSize: "0.8125rem", color: "#78716c" }}>Challans approved & verified</span>
          </div>

          <div
            style={{
              backgroundColor: "#ffffff",
              borderRadius: "0.875rem",
              padding: "1.25rem 1.5rem",
              border: "1px solid #ebe5dc",
              boxShadow: "0 2px 8px rgba(120, 80, 40, 0.03)",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "0.625rem" }}>
              <span style={{ fontSize: "0.75rem", fontWeight: "600", color: "#78716c", textTransform: "uppercase", letterSpacing: "0.04em" }}>
                Pending Fee Audit
              </span>
              <div style={{ backgroundColor: "#fffbeb", color: "#b45309", border: "1px solid #fde68a", padding: "0.45rem", borderRadius: "0.625rem" }}>
                <Clock size={18} />
              </div>
            </div>
            <div style={{ fontSize: "1.5rem", fontWeight: "700", color: pendingCount > 0 ? "#b45309" : "#1c1917" }}>
              {pendingCount}
            </div>
            <span style={{ fontSize: "0.8125rem", color: "#78716c" }}>
              Awaiting accounts review
            </span>
          </div>

          <div
            style={{
              backgroundColor: "#ffffff",
              borderRadius: "0.875rem",
              padding: "1.25rem 1.5rem",
              border: "1px solid #ebe5dc",
              boxShadow: "0 2px 8px rgba(120, 80, 40, 0.03)",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "0.625rem" }}>
              <span style={{ fontSize: "0.75rem", fontWeight: "600", color: "#78716c", textTransform: "uppercase", letterSpacing: "0.04em" }}>
                Unpaid / Rejected Slip
              </span>
              <div style={{ backgroundColor: "#fef2f2", color: "#b91c1c", border: "1px solid #fecaca", padding: "0.45rem", borderRadius: "0.625rem" }}>
                <AlertTriangle size={18} />
              </div>
            </div>
            <div style={{ fontSize: "1.5rem", fontWeight: "700", color: unpaidCount > 0 ? "#b91c1c" : "#1c1917" }}>
              {unpaidCount}
            </div>
            <span style={{ fontSize: "0.8125rem", color: "#78716c" }}>
              Seat held, pending payment
            </span>
          </div>
        </div>

        {/* Global Review Notification Banner */}
        {reviewAlert && (
          <div
            style={{
              padding: "0.875rem 1.25rem",
              borderRadius: "0.5rem",
              marginBottom: "1.25rem",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              backgroundColor: reviewAlert.type === "success" ? "#f0fdf4" : "#fffaf5",
              border: reviewAlert.type === "success" ? "1px solid #bbf7d0" : "1px solid #fed7aa",
              color: reviewAlert.type === "success" ? "#15803d" : "#9a3412",
              fontSize: "0.875rem",
              fontWeight: "600",
            }}
          >
            <span>{reviewAlert.text}</span>
            <button
              onClick={() => setReviewAlert(null)}
              style={{ background: "none", border: "none", cursor: "pointer", color: "inherit" }}
            >
              <X size={16} />
            </button>
          </div>
        )}

        {/* =====================================================================
            Tab Switcher: Enrolled Passengers vs Route Change Requests
        ===================================================================== */}
        <div style={{ display: "flex", gap: "0.5rem", marginBottom: "1.25rem", borderBottom: "1px solid #ebe5dc" }}>
          <button
            onClick={() => setActiveTab("passengers")}
            style={{
              padding: "0.75rem 1.25rem",
              fontSize: "0.9375rem",
              fontWeight: "700",
              color: activeTab === "passengers" ? "#c2410c" : "#78716c",
              borderBottom: activeTab === "passengers" ? "2px solid #ea580c" : "2px solid transparent",
              background: "none",
              borderTop: "none",
              borderLeft: "none",
              borderRight: "none",
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              gap: "0.5rem",
              marginBottom: "-1px",
              transition: "all 0.15s ease",
            }}
          >
            <Users size={16} />
            <span>Enrolled Passengers</span>
            <span
              style={{
                fontSize: "0.75rem",
                padding: "0.15rem 0.5rem",
                borderRadius: "9999px",
                backgroundColor: activeTab === "passengers" ? "#ffedd5" : "#faf8f5",
                color: activeTab === "passengers" ? "#c2410c" : "#78716c",
                border: `1px solid ${activeTab === "passengers" ? "#fed7aa" : "#ebe5dc"}`,
                fontWeight: "600",
              }}
            >
              {registrations.length}
            </span>
          </button>

          <button
            onClick={() => setActiveTab("requests")}
            style={{
              padding: "0.75rem 1.25rem",
              fontSize: "0.9375rem",
              fontWeight: "700",
              color: activeTab === "requests" ? "#c2410c" : "#78716c",
              borderBottom: activeTab === "requests" ? "2px solid #ea580c" : "2px solid transparent",
              background: "none",
              borderTop: "none",
              borderLeft: "none",
              borderRight: "none",
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              gap: "0.5rem",
              marginBottom: "-1px",
              transition: "all 0.15s ease",
            }}
          >
            <ArrowRightLeft size={16} />
            <span>Route Change Requests</span>
            {pendingRequestsCount > 0 ? (
              <span
                style={{
                  fontSize: "0.75rem",
                  padding: "0.15rem 0.5rem",
                  borderRadius: "9999px",
                  backgroundColor: "#ffedd5",
                  color: "#c2410c",
                  border: "1px solid #fed7aa",
                  fontWeight: "700",
                }}
              >
                {pendingRequestsCount} Pending
              </span>
            ) : (
              <span
                style={{
                  fontSize: "0.75rem",
                  padding: "0.15rem 0.5rem",
                  borderRadius: "9999px",
                  backgroundColor: "#faf8f5",
                  color: "#78716c",
                  border: "1px solid #ebe5dc",
                  fontWeight: "600",
                }}
              >
                {changeRequests.length}
              </span>
            )}
          </button>
        </div>

        {/* =====================================================================
            TAB 1: Enrolled Passengers Master View
        ===================================================================== */}
        {activeTab === "passengers" && (
          <>
            {/* 3. Search & Filter Bar */}
            <div
              style={{
                backgroundColor: "#ffffff",
                borderRadius: "0.875rem",
                padding: "1rem 1.25rem",
                border: "1px solid #ebe5dc",
                marginBottom: "1.5rem",
                boxShadow: "0 2px 8px rgba(120, 80, 40, 0.03)",
                display: "flex",
                flexWrap: "wrap",
                gap: "0.875rem",
                alignItems: "center",
                justifyContent: "space-between",
              }}
            >
              <div style={{ position: "relative", flex: 1, minWidth: "260px" }}>
                <Search
                  size={16}
                  style={{
                    position: "absolute",
                    left: "0.875rem",
                    top: "50%",
                    transform: "translateY(-50%)",
                    color: "#78716c",
                  }}
                />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search by student name, roll no, or route..."
                  style={{
                    width: "100%",
                    padding: "0.55rem 0.875rem 0.55rem 2.375rem",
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

              <div style={{ display: "flex", flexWrap: "wrap", gap: "0.625rem", alignItems: "center" }}>
                <select
                  value={routeFilter}
                  onChange={(e) => setRouteFilter(e.target.value)}
                  style={{
                    padding: "0.5rem 0.75rem",
                    borderRadius: "0.5rem",
                    border: "1px solid #ebe5dc",
                    fontSize: "0.8125rem",
                    backgroundColor: "#faf8f5",
                    color: "#57534e",
                    fontWeight: "600",
                    cursor: "pointer",
                    maxWidth: "200px",
                    outline: "none",
                    transition: "all 0.15s ease",
                  }}
                  onFocus={(e) => {
                    e.target.style.backgroundColor = "#ffffff";
                    e.target.style.borderColor = "#ea580c";
                  }}
                  onBlur={(e) => {
                    e.target.style.backgroundColor = "#faf8f5";
                    e.target.style.borderColor = "#ebe5dc";
                  }}
                >
                  <option value="all">All Bus Routes</option>
                  {routes.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.name}
                    </option>
                  ))}
                </select>

                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  style={{
                    padding: "0.5rem 0.75rem",
                    borderRadius: "0.5rem",
                    border: "1px solid #ebe5dc",
                    fontSize: "0.8125rem",
                    backgroundColor: "#faf8f5",
                    color: "#57534e",
                    fontWeight: "600",
                    cursor: "pointer",
                    outline: "none",
                    transition: "all 0.15s ease",
                  }}
                  onFocus={(e) => {
                    e.target.style.backgroundColor = "#ffffff";
                    e.target.style.borderColor = "#ea580c";
                  }}
                  onBlur={(e) => {
                    e.target.style.backgroundColor = "#faf8f5";
                    e.target.style.borderColor = "#ebe5dc";
                  }}
                >
                  <option value="all">All Fee Statuses</option>
                  <option value="paid">Paid (Confirmed)</option>
                  <option value="pending">Pending Audit</option>
                  <option value="unpaid">Unpaid</option>
                  <option value="rejected">Rejected Slip</option>
                </select>

                <select
                  value={typeFilter}
                  onChange={(e) => setTypeFilter(e.target.value)}
                  style={{
                    padding: "0.5rem 0.75rem",
                    borderRadius: "0.5rem",
                    border: "1px solid #ebe5dc",
                    fontSize: "0.8125rem",
                    backgroundColor: "#faf8f5",
                    color: "#57534e",
                    fontWeight: "600",
                    cursor: "pointer",
                    outline: "none",
                    transition: "all 0.15s ease",
                  }}
                  onFocus={(e) => {
                    e.target.style.backgroundColor = "#ffffff";
                    e.target.style.borderColor = "#ea580c";
                  }}
                  onBlur={(e) => {
                    e.target.style.backgroundColor = "#faf8f5";
                    e.target.style.borderColor = "#ebe5dc";
                  }}
                >
                  <option value="all">All Student Types</option>
                  <option value="day_scholar">Day Scholar</option>
                  <option value="hostelite">Hostelite</option>
                </select>

                {(searchQuery || routeFilter !== "all" || statusFilter !== "all" || typeFilter !== "all") && (
                  <button
                    onClick={() => {
                      setSearchQuery("");
                      setRouteFilter("all");
                      setStatusFilter("all");
                      setTypeFilter("all");
                    }}
                    style={{
                      background: "transparent",
                      border: "none",
                      color: "#c2410c",
                      fontSize: "0.75rem",
                      fontWeight: "700",
                      cursor: "pointer",
                      padding: "0.25rem 0.5rem",
                    }}
                  >
                    Reset
                  </button>
                )}
              </div>
            </div>

            {/* =====================================================================
                4. Master Passenger Table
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
              {loading ? (
                <div style={{ padding: "3rem", textAlign: "center", color: "#78716c" }}>
                  <RefreshCw size={24} className="spin" style={{ margin: "0 auto 0.5rem auto", color: "#c2410c" }} />
                  <p style={{ margin: 0, fontSize: "0.875rem", fontWeight: "600" }}>Loading master registrations...</p>
                </div>
              ) : filteredRegistrations.length === 0 ? (
                <div style={{ padding: "3.5rem 1.5rem", textAlign: "center", color: "#78716c" }}>
                  <Users size={36} color="#d6cfc7" style={{ margin: "0 auto 0.75rem auto" }} />
                  <h4 style={{ margin: "0 0 0.25rem 0", color: "#1c1917", fontSize: "1.0625rem", fontWeight: "700" }}>
                    No registrations match your filter
                  </h4>
                  <p style={{ margin: 0, fontSize: "0.8125rem", color: "#78716c" }}>
                    Try adjusting your search criteria or resetting filters above.
                  </p>
                </div>
              ) : (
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
                        <th style={{ padding: "0.75rem 1.25rem" }}>Student</th>
                        <th style={{ padding: "0.75rem 1rem" }}>Category</th>
                        <th style={{ padding: "0.75rem 1rem" }}>Assigned Bus Route</th>
                        <th style={{ padding: "0.75rem 1rem" }}>Trip Type</th>
                        <th style={{ padding: "0.75rem 1rem" }}>Registration Date</th>
                        <th style={{ padding: "0.75rem 1rem" }}>Fee Status</th>
                        <th style={{ padding: "0.75rem 1.25rem", textAlign: "right" }}>Route Management</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredRegistrations.map((r) => {
                        const isDayScholar = r.student_type?.toLowerCase() === "day_scholar";

                        return (
                          <tr
                            key={r.id}
                            style={{
                              borderBottom: "1px solid #f5f0e8",
                              transition: "background 0.15s ease",
                            }}
                            onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = "#faf8f5")}
                            onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = "transparent")}
                          >
                            {/* Student Name & Roll No */}
                            <td style={{ padding: "0.875rem 1.25rem" }}>
                              <div style={{ fontWeight: "700", color: "#1c1917" }}>{r.full_name}</div>
                              <div style={{ fontSize: "0.75rem", color: "#78716c" }}>{r.reg_no || r.email}</div>
                            </td>

                            {/* Category: Soft Green for Day Scholar, Soft Peach for Hostelite */}
                            <td style={{ padding: "0.875rem 1rem" }}>
                              <span
                                style={{
                                  display: "inline-flex",
                                  alignItems: "center",
                                  padding: "0.2rem 0.55rem",
                                  borderRadius: "9999px",
                                  fontSize: "0.75rem",
                                  fontWeight: "600",
                                  backgroundColor: isDayScholar ? "#f0fdf4" : "#ffedd5",
                                  color: isDayScholar ? "#15803d" : "#c2410c",
                                  border: `1px solid ${isDayScholar ? "#bbf7d0" : "#fed7aa"}`,
                                }}
                              >
                                {isDayScholar ? "Day Scholar" : "Hostelite"}
                              </span>
                            </td>

                            {/* Assigned Route: Warm Orange Bus Icon */}
                            <td style={{ padding: "0.875rem 1rem" }}>
                              <div style={{ display: "flex", alignItems: "center", gap: "0.375rem", color: "#1c1917", fontWeight: "600" }}>
                                <Bus size={15} color="#ea580c" style={{ flexShrink: 0 }} />
                                <span style={{ fontSize: "0.8125rem" }}>{r.route_name}</span>
                              </div>
                            </td>

                            {/* Commute Type */}
                            <td style={{ padding: "0.875rem 1rem", fontSize: "0.8125rem", color: "#57534e" }}>
                              {r.trip_type === "one_way"
                                ? "One-Way Commute"
                                : r.trip_type === "two_way"
                                  ? "Two-Way Full Semester"
                                  : r.trip_type || "Two-Way"}
                            </td>

                            {/* Registration Date */}
                            <td style={{ padding: "0.875rem 1rem", fontSize: "0.75rem", color: "#78716c" }}>
                              {r.registered_at
                                ? new Date(r.registered_at).toLocaleDateString([], {
                                  month: "short",
                                  day: "numeric",
                                  year: "numeric",
                                })
                                : "Fall 2026"}
                            </td>

                            {/* Fee Status Badge */}
                            <td style={{ padding: "0.875rem 1rem" }}>
                              <StatusBadge status={r.fee_status} />
                            </td>

                            {/* Admin Action: Transfer Route */}
                            <td style={{ padding: "0.875rem 1.25rem", textAlign: "right" }}>
                              <button
                                onClick={() => handleOpenSwitchModal(r)}
                                title="Transfer student to another bus route"
                                style={{
                                  display: "inline-flex",
                                  alignItems: "center",
                                  gap: "0.35rem",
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
                                <ArrowRightLeft size={13} />
                                <span>Transfer Route</span>
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </>
        )}

        {/* =====================================================================
            TAB 2: Route Change Requests Table
        ===================================================================== */}
        {activeTab === "requests" && (
          <div
            style={{
              backgroundColor: "#ffffff",
              borderRadius: "0.875rem",
              border: "1px solid #ebe5dc",
              boxShadow: "0 2px 8px rgba(120, 80, 40, 0.03)",
              overflow: "hidden",
            }}
          >
            {/* Header & Filter Controls for Requests */}
            <div
              style={{
                padding: "1.25rem 1.5rem",
                borderBottom: "1px solid #ebe5dc",
                display: "flex",
                flexWrap: "wrap",
                gap: "1rem",
                alignItems: "center",
                justifyContent: "space-between",
                backgroundColor: "#faf8f5",
              }}
            >
              <div>
                <h3 style={{ margin: "0 0 0.2rem 0", fontSize: "1.0625rem", fontWeight: "700", color: "#1c1917" }}>
                  Student Route Change Requests
                </h3>
                <p style={{ margin: 0, fontSize: "0.8125rem", color: "#78716c" }}>
                  Review, authorize or decline student bus route transfer requests.
                </p>
              </div>

              {/* Status Filter Chips */}
              <div style={{ display: "flex", gap: "0.375rem" }}>
                {["all", "pending", "approved", "rejected"].map((st) => (
                  <button
                    key={st}
                    onClick={() => setReqStatusFilter(st)}
                    style={{
                      padding: "0.35rem 0.75rem",
                      borderRadius: "0.5rem",
                      fontSize: "0.75rem",
                      fontWeight: "600",
                      textTransform: "capitalize",
                      border: reqStatusFilter === st ? "none" : "1px solid #ebe5dc",
                      cursor: "pointer",
                      backgroundColor: reqStatusFilter === st ? "#c2410c" : "#ffffff",
                      color: reqStatusFilter === st ? "#ffffff" : "#57534e",
                      boxShadow: reqStatusFilter === st ? "0 2px 6px rgba(194, 65, 12, 0.2)" : "none",
                      transition: "all 0.15s ease",
                    }}
                  >
                    {st}
                  </button>
                ))}
              </div>
            </div>

            {/* Requests Table */}
            {filteredRequests.length === 0 ? (
              <div style={{ padding: "3.5rem 1.5rem", textAlign: "center", color: "#78716c" }}>
                <ArrowRightLeft size={32} style={{ margin: "0 auto 0.75rem auto", color: "#d6cfc7" }} />
                <p style={{ margin: "0 0 0.25rem 0", fontWeight: "700", fontSize: "1rem", color: "#1c1917" }}>No route change requests found</p>
                <span style={{ fontSize: "0.8125rem", color: "#78716c" }}>No requests match the selected status filter.</span>
              </div>
            ) : (
              <div style={{ overflowX: "auto" }}>
                <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.8125rem" }}>
                  <thead>
                    <tr style={{ backgroundColor: "#faf8f5", borderBottom: "1px solid #ebe5dc", textAlign: "left", color: "#78716c", fontSize: "0.75rem", fontWeight: "600", textTransform: "uppercase", letterSpacing: "0.04em" }}>
                      <th style={{ padding: "0.75rem 1.25rem" }}>Student Commuter</th>
                      <th style={{ padding: "0.75rem 1.25rem" }}>Current &rarr; Desired Route</th>
                      <th style={{ padding: "0.75rem 1.25rem" }}>Student Stated Reason</th>
                      <th style={{ padding: "0.75rem 1.25rem" }}>Date</th>
                      <th style={{ padding: "0.75rem 1.25rem" }}>Status</th>
                      <th style={{ padding: "0.75rem 1.25rem", textAlign: "right" }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredRequests.map((req) => (
                      <tr
                        key={req.id}
                        style={{
                          borderBottom: "1px solid #f5f0e8",
                          transition: "background 0.15s ease",
                        }}
                        onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = "#faf8f5")}
                        onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = "transparent")}
                      >
                        <td style={{ padding: "0.875rem 1.25rem" }}>
                          <div style={{ fontWeight: "700", color: "#1c1917" }}>{req.student_name}</div>
                          <div style={{ fontSize: "0.75rem", color: "#78716c" }}>{req.student_reg_no || req.student_email}</div>
                        </td>

                        <td style={{ padding: "0.875rem 1.25rem" }}>
                          <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                            <span style={{ fontSize: "0.8125rem", color: "#78716c" }}>{req.current_route_name}</span>
                            <ArrowRightLeft size={13} color="#ea580c" />
                            <span style={{ fontSize: "0.8125rem", fontWeight: "700", color: "#c2410c" }}>{req.requested_route_name}</span>
                          </div>
                        </td>

                        <td style={{ padding: "0.875rem 1.25rem", maxWidth: "260px" }}>
                          <div style={{ fontSize: "0.8125rem", color: "#57534e", fontStyle: "italic", lineHeight: "1.4" }}>
                            "{req.reason}"
                          </div>
                          {req.admin_notes && (
                            <div style={{ fontSize: "0.75rem", color: "#78716c", marginTop: "0.25rem" }}>
                              <strong>Admin Note:</strong> {req.admin_notes}
                            </div>
                          )}
                        </td>

                        <td style={{ padding: "0.875rem 1.25rem", fontSize: "0.75rem", color: "#78716c" }}>
                          {new Date(req.created_at).toLocaleDateString([], { month: "short", day: "numeric", year: "numeric" })}
                        </td>

                        <td style={{ padding: "0.875rem 1.25rem" }}>
                          <span
                            style={{
                              display: "inline-flex",
                              alignItems: "center",
                              gap: "0.25rem",
                              padding: "0.2rem 0.55rem",
                              borderRadius: "9999px",
                              fontSize: "0.75rem",
                              fontWeight: "600",
                              textTransform: "capitalize",
                              backgroundColor:
                                req.status === "approved"
                                  ? "#f0fdf4"
                                  : req.status === "rejected"
                                    ? "#fef2f2"
                                    : req.status === "cancelled"
                                      ? "#faf8f5"
                                      : "#fffbeb",
                              color:
                                req.status === "approved"
                                  ? "#15803d"
                                  : req.status === "rejected"
                                    ? "#b91c1c"
                                    : req.status === "cancelled"
                                      ? "#78716c"
                                      : "#b45309",
                              border: `1px solid ${
                                req.status === "approved"
                                  ? "#bbf7d0"
                                  : req.status === "rejected"
                                    ? "#fecaca"
                                    : req.status === "cancelled"
                                      ? "#ebe5dc"
                                      : "#fde68a"
                              }`,
                            }}
                          >
                            {req.status === "approved" && <CheckCircle size={12} />}
                            {req.status === "rejected" && <XCircle size={12} />}
                            {req.status === "pending" && <Clock size={12} />}
                            {req.status}
                          </span>
                        </td>

                        <td style={{ padding: "0.875rem 1.25rem", textAlign: "right" }}>
                          {req.status === "pending" ? (
                            <div style={{ display: "flex", justifyContent: "flex-end", gap: "0.5rem" }}>
                              <button
                                onClick={() => handleApproveRequest(req)}
                                disabled={reviewSubmitting}
                                style={{
                                  display: "inline-flex",
                                  alignItems: "center",
                                  gap: "0.25rem",
                                  padding: "0.35rem 0.65rem",
                                  backgroundColor: "#15803d",
                                  color: "#ffffff",
                                  border: "none",
                                  borderRadius: "0.5rem",
                                  fontSize: "0.75rem",
                                  fontWeight: "700",
                                  cursor: reviewSubmitting ? "not-allowed" : "pointer",
                                  transition: "background 0.15s ease",
                                }}
                                onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = "#166534")}
                                onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = "#15803d")}
                              >
                                <Check size={12} />
                                <span>Approve</span>
                              </button>
                              <button
                                onClick={() => handleOpenDeclineModal(req)}
                                disabled={reviewSubmitting}
                                style={{
                                  display: "inline-flex",
                                  alignItems: "center",
                                  gap: "0.25rem",
                                  padding: "0.35rem 0.65rem",
                                  backgroundColor: "#ffffff",
                                  color: "#b91c1c",
                                  border: "1px solid #fecaca",
                                  borderRadius: "0.5rem",
                                  fontSize: "0.75rem",
                                  fontWeight: "600",
                                  cursor: reviewSubmitting ? "not-allowed" : "pointer",
                                  transition: "all 0.15s ease",
                                }}
                                onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = "#fef2f2")}
                                onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = "#ffffff")}
                              >
                                <X size={12} />
                                <span>Decline</span>
                              </button>
                            </div>
                          ) : (
                            <span style={{ fontSize: "0.75rem", color: "#78716c" }}>
                              {req.reviewer_name ? `Reviewed by ${req.reviewer_name}` : "Processed"}
                            </span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* =====================================================================
            5. Admin Route Transfer Modal (Warm Orange & Peach Theme)
        ===================================================================== */}
        {switchModalOpen && selectedStudent && (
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
                maxWidth: "520px",
                boxShadow: "0 20px 25px -5px rgba(0, 0, 0, 0.2)",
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
                    <ArrowRightLeft size={18} />
                  </div>
                  <div>
                    <h3 style={{ margin: 0, fontSize: "1.0625rem", fontWeight: "700", color: "#1c1917" }}>
                      Authorize Student Route Transfer
                    </h3>
                    <span style={{ fontSize: "0.75rem", color: "#78716c" }}>
                      Transport Administration Seat Re-Assignment
                    </span>
                  </div>
                </div>
                <button
                  onClick={() => setSwitchModalOpen(false)}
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

              <form onSubmit={handleExecuteSwitch} style={{ padding: "1.5rem" }}>
                {switchError && (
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
                    <AlertTriangle size={16} style={{ marginTop: "2px", flexShrink: 0 }} />
                    <span>{switchError}</span>
                  </div>
                )}

                {switchSuccess && (
                  <div
                    style={{
                      backgroundColor: "#f0fdf4",
                      border: "1px solid #bbf7d0",
                      color: "#15803d",
                      padding: "0.75rem 1rem",
                      borderRadius: "0.5rem",
                      marginBottom: "1.25rem",
                      fontSize: "0.8125rem",
                      display: "flex",
                      alignItems: "center",
                      gap: "0.5rem",
                    }}
                  >
                    <CheckCircle size={16} />
                    <span>{switchSuccess}</span>
                  </div>
                )}

                <div
                  style={{
                    backgroundColor: "#faf8f5",
                    border: "1px solid #ebe5dc",
                    borderRadius: "0.625rem",
                    padding: "1rem",
                    marginBottom: "1.25rem",
                  }}
                >
                  <div style={{ fontSize: "0.75rem", color: "#78716c", textTransform: "uppercase", fontWeight: "600", letterSpacing: "0.04em", marginBottom: "0.25rem" }}>
                    Student Information
                  </div>
                  <div style={{ fontSize: "1rem", fontWeight: "700", color: "#1c1917" }}>
                    {selectedStudent.full_name}
                  </div>
                  <div style={{ fontSize: "0.8125rem", color: "#57534e", marginTop: "0.15rem" }}>
                    {selectedStudent.reg_no || "No Reg"} • {selectedStudent.email}
                  </div>
                  <div style={{ marginTop: "0.5rem", fontSize: "0.8125rem", color: "#c2410c", fontWeight: "600" }}>
                    Current Assigned Route: <strong>{selectedStudent.route_name}</strong>
                  </div>
                </div>

                <div style={{ marginBottom: "1.5rem" }}>
                  <label
                    style={{
                      display: "block",
                      fontSize: "0.75rem",
                      fontWeight: "600",
                      color: "#78716c",
                      textTransform: "uppercase",
                      letterSpacing: "0.04em",
                      marginBottom: "0.375rem",
                    }}
                  >
                    Transfer to Target Route: *
                  </label>
                  <select
                    value={targetRouteId}
                    onChange={(e) => setTargetRouteId(e.target.value)}
                    style={{
                      width: "100%",
                      padding: "0.625rem 0.75rem",
                      borderRadius: "0.5rem",
                      border: "1px solid #ebe5dc",
                      fontSize: "0.875rem",
                      backgroundColor: "#faf8f5",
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
                  >
                    <option value="">-- Choose New Destination Route --</option>
                    {routes.map((r) => {
                      const isCurrent = r.id === selectedStudent.route_id;
                      const seatsLeft = Math.max(0, (r.seats_total || 55) - (r.seats_taken || 0));
                      const isFull = seatsLeft <= 0;

                      return (
                        <option key={r.id} value={r.id} disabled={isCurrent || isFull}>
                          {r.name} {isCurrent ? "(Current Assigned Route)" : isFull ? "(FULL)" : `(${seatsLeft} seats open)`}
                        </option>
                      );
                    })}
                  </select>
                </div>

                <div style={{ display: "flex", justifyContent: "flex-end", gap: "0.75rem" }}>
                  <button
                    type="button"
                    onClick={() => setSwitchModalOpen(false)}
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
                    disabled={switchSubmitting}
                    style={{
                      padding: "0.5rem 1.25rem",
                      border: "none",
                      backgroundColor: "#c2410c",
                      borderRadius: "0.5rem",
                      fontSize: "0.8125rem",
                      fontWeight: "700",
                      color: "#ffffff",
                      cursor: switchSubmitting ? "not-allowed" : "pointer",
                      boxShadow: "0 2px 6px rgba(194, 65, 12, 0.25)",
                      transition: "background 0.15s ease",
                    }}
                    onMouseEnter={(e) => {
                      if (!switchSubmitting) e.currentTarget.style.backgroundColor = "#9a3412";
                    }}
                    onMouseLeave={(e) => {
                      if (!switchSubmitting) e.currentTarget.style.backgroundColor = "#c2410c";
                    }}
                  >
                    {switchSubmitting ? "Authorizing..." : "Authorize & Transfer Seat"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* =====================================================================
            6. Decline Route Transfer Request Modal (Warm Orange & Peach Theme)
        ===================================================================== */}
        {declineModalOpen && selectedReqForDecline && (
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
                maxWidth: "480px",
                boxShadow: "0 20px 25px -5px rgba(0, 0, 0, 0.2)",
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
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: "0.625rem" }}>
                  <div
                    style={{
                      backgroundColor: "#fee2e2",
                      color: "#b91c1c",
                      padding: "0.5rem",
                      borderRadius: "0.625rem",
                      border: "1px solid #fecaca",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    <XCircle size={18} />
                  </div>
                  <div>
                    <h3 style={{ margin: 0, fontSize: "1.0625rem", fontWeight: "700", color: "#1c1917" }}>
                      Decline Route Transfer Request
                    </h3>
                    <span style={{ fontSize: "0.75rem", color: "#78716c" }}>
                      Submit feedback to student commuter
                    </span>
                  </div>
                </div>
                <button
                  onClick={() => setDeclineModalOpen(false)}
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

              <form onSubmit={handleConfirmDecline} style={{ padding: "1.5rem" }}>
                <p style={{ margin: "0 0 1rem 0", fontSize: "0.875rem", color: "#57534e", lineHeight: "1.5" }}>
                  Provide an administrative note explaining why <strong>{selectedReqForDecline.student_name}</strong>'s request to switch to <strong>{selectedReqForDecline.requested_route_name}</strong> is being declined. This will be sent as an in-app alert to the student.
                </p>

                <div style={{ marginBottom: "1.25rem" }}>
                  <label style={{ display: "block", marginBottom: "0.375rem", fontSize: "0.75rem", fontWeight: "600", color: "#78716c", textTransform: "uppercase", letterSpacing: "0.04em" }}>
                    Decline Reason / Administrative Feedback *
                  </label>
                  <textarea
                    value={declineReason}
                    onChange={(e) => setDeclineReason(e.target.value)}
                    rows={3}
                    placeholder="e.g. Route seat capacity exhausted, stop conflict with university shift..."
                    style={{
                      width: "100%",
                      padding: "0.625rem 0.75rem",
                      borderRadius: "0.5rem",
                      border: "1px solid #ebe5dc",
                      backgroundColor: "#faf8f5",
                      fontSize: "0.875rem",
                      color: "#1c1917",
                      outline: "none",
                      fontFamily: "inherit",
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

                <div style={{ display: "flex", justifyContent: "flex-end", gap: "0.75rem" }}>
                  <button
                    type="button"
                    onClick={() => setDeclineModalOpen(false)}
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
                    disabled={reviewSubmitting}
                    style={{
                      padding: "0.5rem 1.25rem",
                      border: "none",
                      backgroundColor: "#b91c1c",
                      borderRadius: "0.5rem",
                      fontSize: "0.8125rem",
                      fontWeight: "700",
                      color: "#ffffff",
                      cursor: reviewSubmitting ? "not-allowed" : "pointer",
                      boxShadow: "0 2px 6px rgba(185, 28, 28, 0.25)",
                      transition: "background 0.15s ease",
                    }}
                    onMouseEnter={(e) => {
                      if (!reviewSubmitting) e.currentTarget.style.backgroundColor = "#991b1b";
                    }}
                    onMouseLeave={(e) => {
                      if (!reviewSubmitting) e.currentTarget.style.backgroundColor = "#b91c1c";
                    }}
                  >
                    {reviewSubmitting ? "Declining..." : "Confirm Decline"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </Layout>
  );
};

export default AdminRegistrations;
