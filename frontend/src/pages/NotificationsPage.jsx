/**
 * Notification Center for UniGo.
 * Redesigned with warm lighter tones, lesser repetitive data,
 * and enhanced visual status meters.
 */

import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  Bell,
  CheckCheck,
  Clock,
  AlertTriangle,
  CheckCircle,
  FileText,
  RefreshCw,
  ChevronRight,
  ArrowRight,
  Inbox,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import Layout from "../components/Layout";
import API from "../api/client";

export const NotificationsPage = () => {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("all"); // 'all' | 'unread' | 'action_required' | 'approved'
  const [refreshing, setRefreshing] = useState(false);

  // Fetch all user notifications from backend
  const fetchNotifications = async () => {
    try {
      setRefreshing(true);
      const res = await API.get("/notifications");
      setNotifications(res.data.notifications || []);
      setUnreadCount(res.data.unread_count || 0);
    } catch (err) {
      console.error("Failed to load notifications list:", err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchNotifications();
  }, []);

  // Mark single notification as read
  const handleMarkAsRead = async (id) => {
    try {
      await API.post(`/notifications/${id}/read`);
      setNotifications((prev) =>
        prev.map((n) => (n.id === id ? { ...n, is_read: true } : n))
      );
      setUnreadCount((prev) => Math.max(0, prev - 1));
    } catch (err) {
      console.error("Failed to mark notification as read:", err);
    }
  };

  // Mark all notifications as read
  const handleMarkAllAsRead = async () => {
    try {
      await API.post("/notifications/read-all");
      setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
      setUnreadCount(0);
    } catch (err) {
      console.error("Failed to mark all notifications as read:", err);
    }
  };

  // Action CTA handler
  const handleAction = (item) => {
    if (!item.is_read) {
      handleMarkAsRead(item.id);
    }

    const titleLower = (item.title || "").toLowerCase();
    const msgLower = (item.message || "").toLowerCase();

    if (titleLower.includes("wrong") || titleLower.includes("reject") || msgLower.includes("reject")) {
      navigate("/student");
    } else if (titleLower.includes("verified") || titleLower.includes("approv")) {
      navigate("/student");
    } else if (titleLower.includes("receipt") || msgLower.includes("uploaded")) {
      if (user?.role === "accounts") {
        navigate("/accounts/receipts");
      } else {
        navigate("/admin");
      }
    } else {
      if (user?.role === "student") navigate("/student");
      else if (user?.role === "accounts") navigate("/accounts");
      else navigate("/admin");
    }
  };

  // Helper classification functions
  const isWrongSlipNotif = (item) => {
    const t = (item.title || "").toLowerCase();
    const m = (item.message || "").toLowerCase();
    return t.includes("wrong") || t.includes("reject") || m.includes("reject");
  };

  const isVerifiedNotif = (item) => {
    const t = (item.title || "").toLowerCase();
    return t.includes("verified") || t.includes("approv");
  };

  // Filtered notifications list
  const filteredNotifications = notifications.filter((item) => {
    if (activeTab === "unread") return !item.is_read;
    if (activeTab === "action_required") return isWrongSlipNotif(item);
    if (activeTab === "approved") return isVerifiedNotif(item);
    return true; // 'all'
  });

  const actionRequiredCount = notifications.filter(isWrongSlipNotif).length;
  const approvedCount = notifications.filter(isVerifiedNotif).length;

  return (
    <Layout>
        <div style={{ maxWidth: "1280px", margin: "0 auto", padding: "1.5rem" }}>
          {/* =====================================================================
            1. Top Header Bar (Warm Lighter Style)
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
                  <Bell size={22} />
                </div>
                <div>
                  <h1 style={{ margin: 0, fontSize: "1.5rem", fontWeight: "700", color: "#1c1917", letterSpacing: "-0.01em", lineHeight: "1.25" }}>
                    Notification Center
                  </h1>
                </div>
              </div>
            </div>

            <div style={{ display: "flex", alignItems: "center", gap: "0.625rem" }}>
              <button
                onClick={fetchNotifications}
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
                <span>Refresh</span>
              </button>

              {unreadCount > 0 && (
                <button
                  onClick={handleMarkAllAsRead}
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "0.375rem",
                    padding: "0.5rem 0.875rem",
                    backgroundColor: "#ffffff",
                    border: "1px solid #fed7aa",
                    borderRadius: "0.5rem",
                    fontSize: "0.8125rem",
                    fontWeight: "600",
                    color: "#c2410c",
                    cursor: "pointer",
                    boxShadow: "0 1px 3px rgba(120, 80, 40, 0.04)",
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
                  <CheckCheck size={15} style={{ color: "#ea580c" }} />
                  <span>Mark All Read ({unreadCount})</span>
                </button>
              )}
            </div>
          </div>

          {/* =====================================================================
            2. Enhanced Visual Status & Health Meter
        ===================================================================== */}
          <div
            style={{
              backgroundColor: "#ffffff",
              borderRadius: "0.875rem",
              padding: "1.25rem 1.5rem",
              border: "1px solid #ebe5dc",
              boxShadow: "0 2px 8px rgba(120, 80, 40, 0.03)",
              marginBottom: "1.5rem",
              display: "flex",
              flexWrap: "wrap",
              alignItems: "center",
              justifyContent: "space-between",
              gap: "1.25rem",
            }}
          >
            {/* Left Side: Dynamic Status State */}
            <div style={{ display: "flex", alignItems: "center", gap: "0.875rem", minWidth: "260px", flex: 1 }}>
              <div
                style={{
                  width: "44px",
                  height: "44px",
                  borderRadius: "0.75rem",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  flexShrink: 0,
                  backgroundColor: actionRequiredCount > 0 ? "#fff7ed" : approvedCount > 0 ? "#f0fdf4" : "#ffedd5",
                  color: actionRequiredCount > 0 ? "#c2410c" : approvedCount > 0 ? "#15803d" : "#ea580c",
                  border: actionRequiredCount > 0 ? "1px solid #fed7aa" : approvedCount > 0 ? "1px solid #bbf7d0" : "1px solid #fed7aa",
                  boxShadow: "0 1px 3px rgba(120, 80, 40, 0.04)",
                }}
              >
                {actionRequiredCount > 0 ? (
                  <AlertTriangle size={22} />
                ) : approvedCount > 0 ? (
                  <CheckCircle size={22} />
                ) : (
                  <Bell size={22} />
                )}
              </div>

              <div>
                <h3 style={{ margin: "0 0 0.2rem 0", fontSize: "1.0625rem", fontWeight: "700", color: "#1c1917" }}>
                  {actionRequiredCount > 0
                    ? `${actionRequiredCount} Action Required on Fee Challan`
                    : unreadCount > 0
                      ? `${unreadCount} Unread Transit Alert${unreadCount > 1 ? "s" : ""}`
                      : "All Caught Up — No Pending Actions"}
                </h3>
                <p style={{ margin: 0, fontSize: "0.8125rem", color: "#78716c", lineHeight: "1.4" }}>
                  {actionRequiredCount > 0
                    ? "Your fee voucher was reviewed by the Accounts Officer and marked for correction. Submit an updated receipt to confirm your seat."
                    : approvedCount > 0
                      ? "Your payment is confirmed and your campus bus seat registration is active for the semester."
                      : "Track university fleet schedules, Friday timetables, and seat verification milestones."}
                </p>
              </div>
            </div>

            {/* Right Side: Visual Distribution Bar & Status Pills */}
            <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem", alignItems: "flex-end" }}>
              {/* Visual Ratio Health Bar */}
              {notifications.length > 0 && (
                <div
                  style={{
                    width: "160px",
                    height: "6px",
                    backgroundColor: "#f5f0e8",
                    borderRadius: "9999px",
                    overflow: "hidden",
                    display: "flex",
                  }}
                  title="Notifications distribution"
                >
                  {actionRequiredCount > 0 && (
                    <div
                      style={{
                        width: `${(actionRequiredCount / notifications.length) * 100}%`,
                        backgroundColor: "#ea580c",
                      }}
                    />
                  )}
                  {approvedCount > 0 && (
                    <div
                      style={{
                        width: `${(approvedCount / notifications.length) * 100}%`,
                        backgroundColor: "#10b981",
                      }}
                    />
                  )}
                  {notifications.length - actionRequiredCount - approvedCount > 0 && (
                    <div
                      style={{
                        flex: 1,
                        backgroundColor: "#d6d3d1",
                      }}
                    />
                  )}
                </div>
              )}

              {/* Compact Metric Chips */}
              <div style={{ display: "flex", gap: "0.375rem", flexWrap: "wrap" }}>
                {actionRequiredCount > 0 && (
                  <span
                    style={{
                      fontSize: "0.6875rem",
                      fontWeight: "600",
                      padding: "0.2rem 0.55rem",
                      borderRadius: "9999px",
                      backgroundColor: "#fff7ed",
                      color: "#c2410c",
                      border: "1px solid #fed7aa",
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "0.25rem",
                    }}
                  >
                    <span style={{ width: "6px", height: "6px", borderRadius: "50%", backgroundColor: "#ea580c" }} />
                    {actionRequiredCount} Action
                  </span>
                )}

                {approvedCount > 0 && (
                  <span
                    style={{
                      fontSize: "0.6875rem",
                      fontWeight: "600",
                      padding: "0.2rem 0.55rem",
                      borderRadius: "9999px",
                      backgroundColor: "#f0fdf4",
                      color: "#15803d",
                      border: "1px solid #bbf7d0",
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "0.25rem",
                    }}
                  >
                    <span style={{ width: "6px", height: "6px", borderRadius: "50%", backgroundColor: "#10b981" }} />
                    {approvedCount} Verified
                  </span>
                )}

                <span
                  style={{
                    fontSize: "0.6875rem",
                    fontWeight: "600",
                    padding: "0.2rem 0.55rem",
                    borderRadius: "9999px",
                    backgroundColor: "#faf8f5",
                    color: "#78716c",
                    border: "1px solid #ebe5dc",
                  }}
                >
                  {notifications.length} Total
                </span>
              </div>
            </div>
          </div>

          {/* =====================================================================
            3. Warm Floating Filter Pills
        ===================================================================== */}
          <div
            style={{
              display: "flex",
              gap: "0.5rem",
              marginBottom: "1.25rem",
              overflowX: "auto",
              paddingBottom: "0.25rem",
            }}
          >
            {[
              { id: "all", label: "All Alerts", count: notifications.length },
              { id: "unread", label: "Unread", count: unreadCount },
              { id: "action_required", label: "Needs Attention", count: actionRequiredCount },
              { id: "approved", label: "Approved", count: approvedCount },
            ].map((tab) => {
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "0.375rem",
                    padding: "0.45rem 0.875rem",
                    borderRadius: "9999px",
                    border: isActive ? "1px solid #c2410c" : "1px solid #ebe5dc",
                    backgroundColor: isActive ? "#c2410c" : "#ffffff",
                    color: isActive ? "#ffffff" : "#57534e",
                    fontWeight: isActive ? "700" : "600",
                    fontSize: "0.8125rem",
                    cursor: "pointer",
                    transition: "all 0.15s ease",
                    boxShadow: isActive ? "0 2px 6px rgba(194, 65, 12, 0.2)" : "0 1px 2px rgba(120, 80, 40, 0.03)",
                    whiteSpace: "nowrap",
                  }}
                >
                  <span>{tab.label}</span>
                  <span
                    style={{
                      fontSize: "0.6875rem",
                      padding: "0.1rem 0.4rem",
                      borderRadius: "9999px",
                      backgroundColor: isActive ? "rgba(255, 255, 255, 0.25)" : "#f5f0e8",
                      color: isActive ? "#ffffff" : "#78716c",
                      fontWeight: "600",
                    }}
                  >
                    {tab.count}
                  </span>
                </button>
              );
            })}
          </div>

          {/* =====================================================================
            4. Notifications Feed (Warm Card Design)
        ===================================================================== */}
          {loading ? (
            <div style={{ textAlign: "center", padding: "3rem 1rem", color: "#78716c" }}>
              <RefreshCw size={26} style={{ animation: "spin 1s linear infinite", margin: "0 auto 0.75rem auto", color: "#c2410c" }} />
              <p style={{ margin: 0, fontSize: "0.875rem", fontWeight: "600" }}>Loading your notifications...</p>
            </div>
          ) : filteredNotifications.length === 0 ? (
            <div
              style={{
                textAlign: "center",
                padding: "3.5rem 1.5rem",
                backgroundColor: "#ffffff",
                borderRadius: "0.875rem",
                border: "1px dashed #ded7cb",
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
                  boxShadow: "0 2px 8px rgba(234, 88, 12, 0.08)",
                }}
              >
                <Inbox size={28} />
              </div>
              <h3 style={{ margin: "0 0 0.35rem 0", fontSize: "1.125rem", fontWeight: "700", color: "#1c1917" }}>
                No notifications in this category
              </h3>
              <p style={{ margin: 0, fontSize: "0.8125rem", color: "#78716c" }}>
                {activeTab === "unread"
                  ? "You have reviewed all your alerts. All caught up!"
                  : activeTab === "action_required"
                    ? "Great news! You have no rejected fee slips or urgent actions pending."
                    : "No notifications recorded yet."}
              </p>
            </div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
              {filteredNotifications.map((item) => {
                const isWrongSlip = isWrongSlipNotif(item);
                const isVerified = isVerifiedNotif(item);

                // Extract any rejection reason quote if present
                let rejectReasonText = "";
                if (isWrongSlip && item.message?.includes("'")) {
                  const parts = item.message.split("'");
                  if (parts.length >= 2) {
                    rejectReasonText = parts[1];
                  }
                }

                let cardBg = "#ffffff";
                let cardBorder = "#ebe5dc";
                let accentColor = "#d6d3d1";

                if (isWrongSlip) {
                  cardBorder = "#fed7aa";
                  accentColor = "#ea580c";
                } else if (isVerified) {
                  cardBorder = "#bbf7d0";
                  accentColor = "#15803d";
                } else if (!item.is_read) {
                  cardBorder = "#fed7aa";
                  accentColor = "#ea580c";
                }

                return (
                  <div
                    key={item.id}
                    style={{
                      backgroundColor: cardBg,
                      border: `1px solid ${cardBorder}`,
                      borderLeft: `4px solid ${accentColor}`,
                      borderRadius: "0.875rem",
                      padding: "1.25rem 1.5rem",
                      boxShadow: item.is_read ? "0 1px 2px rgba(120, 80, 40, 0.02)" : "0 2px 8px rgba(120, 80, 40, 0.03)",
                      transition: "all 0.15s ease",
                    }}
                  >
                    <div style={{ display: "flex", alignItems: "flex-start", gap: "0.875rem" }}>
                      {/* Status Squircle Icon */}
                      <div style={{ flexShrink: 0, marginTop: "2px" }}>
                        {isWrongSlip ? (
                          <div
                            style={{
                              backgroundColor: "#fff7ed",
                              color: "#c2410c",
                              border: "1px solid #fed7aa",
                              width: "38px",
                              height: "38px",
                              borderRadius: "0.75rem",
                              display: "flex",
                              alignItems: "center",
                              justifyContent: "center",
                            }}
                          >
                            <AlertTriangle size={18} />
                          </div>
                        ) : isVerified ? (
                          <div
                            style={{
                              backgroundColor: "#f0fdf4",
                              color: "#15803d",
                              border: "1px solid #bbf7d0",
                              width: "38px",
                              height: "38px",
                              borderRadius: "0.75rem",
                              display: "flex",
                              alignItems: "center",
                              justifyContent: "center",
                            }}
                          >
                            <CheckCircle size={18} />
                          </div>
                        ) : (
                          <div
                            style={{
                              backgroundColor: "#ffedd5",
                              color: "#ea580c",
                              border: "1px solid #fed7aa",
                              width: "38px",
                              height: "38px",
                              borderRadius: "0.75rem",
                              display: "flex",
                              alignItems: "center",
                              justifyContent: "center",
                            }}
                          >
                            <Bell size={18} />
                          </div>
                        )}
                      </div>

                      {/* Content Details */}
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div
                          style={{
                            display: "flex",
                            flexWrap: "wrap",
                            alignItems: "center",
                            justifyContent: "space-between",
                            gap: "0.5rem",
                            marginBottom: "0.375rem",
                          }}
                        >
                          <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", flexWrap: "wrap" }}>
                            <h3
                              style={{
                                margin: 0,
                                fontSize: "1.0625rem",
                                fontWeight: "700",
                                color: isWrongSlip ? "#9a3412" : "#1c1917",
                                lineHeight: "1.3",
                              }}
                            >
                              {isWrongSlip ? "Challan Slip Requires Correction" : item.title}
                            </h3>

                            {isWrongSlip && (
                              <span
                                style={{
                                  backgroundColor: "#fff7ed",
                                  color: "#9a3412",
                                  border: "1px solid #fed7aa",
                                  fontSize: "0.6875rem",
                                  fontWeight: "600",
                                  padding: "0.15rem 0.5rem",
                                  borderRadius: "9999px",
                                }}
                              >
                                Action Required
                              </span>
                            )}

                            {!item.is_read && (
                              <span
                                style={{
                                  backgroundColor: "#ffedd5",
                                  color: "#c2410c",
                                  border: "1px solid #fed7aa",
                                  fontSize: "0.6875rem",
                                  fontWeight: "600",
                                  padding: "0.15rem 0.5rem",
                                  borderRadius: "9999px",
                                }}
                              >
                                New
                              </span>
                            )}
                          </div>

                          <span
                            style={{
                              display: "inline-flex",
                              alignItems: "center",
                              gap: "0.3rem",
                              fontSize: "0.75rem",
                              color: "#78716c",
                              fontWeight: "500",
                            }}
                          >
                            <Clock size={12} />
                            {new Date(item.created_at).toLocaleString([], {
                              month: "short",
                              day: "numeric",
                              year: "numeric",
                              hour: "2-digit",
                              minute: "2-digit",
                            })}
                          </span>
                        </div>

                        <p
                          style={{
                            margin: "0 0 0.5rem 0",
                            fontSize: "0.8125rem",
                            color: "#57534e",
                            lineHeight: "1.5",
                          }}
                        >
                          {item.message}
                        </p>

                        {/* Highlighted Auditor Note for Rejections */}
                        {rejectReasonText && (
                          <div
                            style={{
                              backgroundColor: "#fffaf5",
                              border: "1px solid #fed7aa",
                              borderRadius: "0.625rem",
                              padding: "0.625rem 0.875rem",
                              marginBottom: "0.75rem",
                              fontSize: "0.8125rem",
                              color: "#9a3412",
                              lineHeight: "1.4",
                            }}
                          >
                            <strong>Accounts Auditor Feedback:</strong> "{rejectReasonText}"
                          </div>
                        )}

                        {/* Action Buttons */}
                        <div style={{ display: "flex", alignItems: "center", gap: "0.625rem", flexWrap: "wrap", marginTop: "0.5rem" }}>
                          {isWrongSlip ? (
                            <button
                              onClick={() => handleAction(item)}
                              style={{
                                display: "inline-flex",
                                alignItems: "center",
                                gap: "0.375rem",
                                padding: "0.45rem 0.875rem",
                                backgroundColor: "#c2410c",
                                color: "#ffffff",
                                border: "none",
                                borderRadius: "0.5rem",
                                fontSize: "0.8125rem",
                                fontWeight: "600",
                                cursor: "pointer",
                                boxShadow: "0 2px 6px rgba(194, 65, 12, 0.2)",
                                transition: "background 0.15s ease",
                              }}
                              onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = "#9a3412")}
                              onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = "#c2410c")}
                            >
                              <span>Re-Upload Corrected Fee Slip</span>
                              <ArrowRight size={13} />
                            </button>
                          ) : isVerified ? (
                            <button
                              onClick={() => handleAction(item)}
                              style={{
                                display: "inline-flex",
                                alignItems: "center",
                                gap: "0.375rem",
                                padding: "0.45rem 0.875rem",
                                backgroundColor: "#15803d",
                                color: "#ffffff",
                                border: "none",
                                borderRadius: "0.5rem",
                                fontSize: "0.8125rem",
                                fontWeight: "600",
                                cursor: "pointer",
                                boxShadow: "0 2px 6px rgba(21, 128, 61, 0.18)",
                                transition: "background 0.15s ease",
                              }}
                              onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = "#166534")}
                              onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = "#15803d")}
                            >
                              <span>View Confirmed Bus Pass</span>
                              <ArrowRight size={13} />
                            </button>
                          ) : null}

                          {!item.is_read && (
                            <button
                              onClick={() => handleMarkAsRead(item.id)}
                              style={{
                                padding: "0.45rem 0.85rem",
                                backgroundColor: "#ffffff",
                                color: "#57534e",
                                border: "1px solid #ebe5dc",
                                borderRadius: "0.5rem",
                                fontSize: "0.8125rem",
                                fontWeight: "600",
                                cursor: "pointer",
                                transition: "all 0.15s ease",
                              }}
                              onMouseEnter={(e) => {
                                e.currentTarget.style.backgroundColor = "#faf7f2";
                                e.currentTarget.style.borderColor = "#ded7cb";
                                e.currentTarget.style.color = "#1c1917";
                              }}
                              onMouseLeave={(e) => {
                                e.currentTarget.style.backgroundColor = "#ffffff";
                                e.currentTarget.style.borderColor = "#ebe5dc";
                                e.currentTarget.style.color = "#57534e";
                              }}
                            >
                              Mark as read
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
    </Layout>
  );
};

export default NotificationsPage;
