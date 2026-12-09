/**
 * Shared Layout component for UniGo application portals (Student, Accounts, Admin).
 * Features:
 *   - Dynamic role-aware sidebar navigation (Accounts, Student, Admin).
 *   - Responsive top header bar with live NotificationBell, user profile badge, and Sign Out.
 *   - Clean layout container wrapping child views or nested router outlets.
 */

import React, { useState } from "react";
import { Link, useLocation, useNavigate, Outlet } from "react-router-dom";
import {
  Bus,
  LayoutDashboard,
  FileCheck,
  History,
  Users,
  Clock,
  MapPin,
  LogOut,
  Menu,
  X,
  CreditCard,
  ShieldCheck,
  ChevronRight,
  Bell,
  ArrowRightLeft,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import NotificationBell from "./NotificationBell";

export const Layout = ({ children }) => {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  // Persistent sidebar collapsed state across page transitions
  const [sidebarCollapsed, setSidebarCollapsed] = useState(() => {
    try {
      return localStorage.getItem("unigo_sidebar_collapsed") === "true";
    } catch {
      return false;
    }
  });
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const toggleSidebar = () => {
    setSidebarCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem("unigo_sidebar_collapsed", String(next));
      } catch { }
      return next;
    });
  };

  // Role-specific navigation links
  const getNavItems = () => {
    const role = user?.role || "student";

    if (role === "accounts") {
      return [
        {
          name: "Dashboard Overview",
          path: "/accounts",
          icon: LayoutDashboard,
          description: "Financial KPIs & daily metrics",
        },
        {
          name: "Pending Receipts",
          path: "/accounts/receipts",
          icon: FileCheck,
          description: "Active review & verification queue",
        },
        {
          name: "Audit History",
          path: "/accounts/history",
          icon: History,
          description: "Approved & rejected slips ledger",
        },
        {
          name: "Student Ledger",
          path: "/accounts/students",
          icon: Users,
          description: "Financial dossiers & audit trails",
        },
        {
          name: "Notifications",
          path: "/notifications",
          icon: Bell,
          description: "Challan alerts & system notices",
        },
      ];
    }

    if (role === "admin") {
      return [
        {
          name: "Fleet & Routes",
          path: "/admin",
          icon: Bus,
          description: "Bus routes, seats & fares",
        },
        {
          name: "Student Registrations",
          path: "/admin/registrations",
          icon: Users,
          description: "Semester route enrollment list",
        },
        {
          name: "Schedules & Friday",
          path: "/admin/schedules",
          icon: Clock,
          description: "Exam & Friday early departure",
        },
        {
          name: "Notifications",
          path: "/notifications",
          icon: Bell,
          description: "Challan alerts & system notices",
        },
      ];
    }

    // Default: Student Portal
    return [
      {
        name: "My Commute & Fee",
        path: "/student",
        icon: Bus,
        description: "Assigned route & challan upload",
      },
      {
        name: "Route Enrollment",
        path: "/student/routes",
        icon: MapPin,
        description: "Browse bus routes & stops",
      },
      {
        name: "Change Route",
        path: "/student/change-route",
        icon: ArrowRightLeft,
        description: "Request official route transfer",
      },
      {
        name: "Notifications",
        path: "/notifications",
        icon: Bell,
        description: "Fee status alerts & updates",
      },
    ];
  };

  const navItems = getNavItems();

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  const getRoleLabel = () => {
    switch (user?.role) {
      case "accounts":
        return "Accounts Officer (Auditor)";
      case "admin":
        return "Transport Administrator";
      default:
        return "Student (Commuter)";
    }
  };

  const getBreadcrumbTitle = () => {
    const path = location.pathname;
    if (path.includes("notifications")) return "Notifications";
    if (path === "/accounts") return "Accounts Overview Dashboard";
    if (path === "/accounts/receipts") return "Pending Receipts Verification Queue";
    if (path.startsWith("/accounts/receipts/")) return "Verify Challan Slip";
    if (path === "/accounts/history") return "Receipts Audit History Ledger";
    if (path === "/accounts/students") return "Student Transport Ledger";
    if (path.startsWith("/accounts/students/")) return "Student Financial Dossier & Audit Timeline";
    if (path === "/admin/registrations") return "Student Registrations";
    if (path === "/admin/schedules") return "Schedules & Friday";
    if (path.startsWith("/admin")) return "Fleet & Routes";
    if (path === "/student/routes") return "Campus Bus Routes & Seat Enrollment";
    if (path === "/student/change-route") return "Route Change & Transfer Request";
    if (path.startsWith("/student")) return "Student Commute & Fee Voucher";
    return user?.role === "accounts" ? "Accounts Officer Verification" : user?.role === "admin" ? "Transport Administration" : "Student Commute";
  };

  return (
    <div style={{ display: "flex", minHeight: "100vh", backgroundColor: "#faf7f2", color: "#292524", fontFamily: "system-ui, -apple-system, sans-serif" }}>
      {/* =====================================================================
          1. Sidebar Navigation (Desktop + Mobile Drawer) - Warm Light Tone
      ===================================================================== */}
      <aside
        style={{
          width: sidebarCollapsed ? "76px" : "260px",
          backgroundColor: "#ffffff",
          color: "#292524",
          display: "flex",
          flexDirection: "column",
          transition: "width 0.2s ease-in-out",
          position: "sticky",
          top: 0,
          height: "100vh",
          zIndex: 110,
          borderRight: "1px solid #ebe5dc",
          boxShadow: "2px 0 12px rgba(120, 80, 40, 0.03)",
        }}
      >
        {/* Brand Header */}
        <div
          style={{
            padding: "1.25rem 1rem",
            display: "flex",
            alignItems: "center",
            justifyContent: sidebarCollapsed ? "center" : "space-between",
            borderBottom: "1px solid #ebe5dc",
          }}
        >
          {!sidebarCollapsed ? (
            <>
              <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", overflow: "hidden" }}>
                <div
                  style={{
                    backgroundColor: "#ffedd5",
                    color: "#ea580c",
                    padding: "0.55rem",
                    borderRadius: "0.75rem",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    flexShrink: 0,
                    boxShadow: "0 1px 3px rgba(234, 88, 12, 0.08)",
                    border: "1px solid #fed7aa",
                  }}
                >
                  <Bus size={20} />
                </div>
                <div style={{ whiteSpace: "nowrap" }}>
                  <h2 style={{ margin: 0, fontSize: "1.0625rem", fontWeight: "700", color: "#1c1917", letterSpacing: "-0.01em" }}>
                    UniGo
                  </h2>
                  <span style={{ fontSize: "0.6875rem", color: "#78716c", fontWeight: "600", display: "block" }}>
                    FAST-NUCES CFD
                  </span>
                </div>
              </div>

              {/* Close / Collapse Icon */}
              <button
                onClick={toggleSidebar}
                style={{
                  background: "transparent",
                  border: "none",
                  color: "#52525b",
                  cursor: "pointer",
                  padding: "0.35rem",
                  borderRadius: "0.375rem",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  transition: "all 0.15s ease",
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.backgroundColor = "#f4f4f5";
                  e.currentTarget.style.color = "#ea580c";
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.backgroundColor = "transparent";
                  e.currentTarget.style.color = "#52525b";
                }}
                title="Collapse sidebar (Full screen mode)"
              >
                <Menu size={18} />
              </button>
            </>
          ) : (
            /* Open / Expand Icon (Visible in full screen mode to reopen anytime) */
            <button
              onClick={toggleSidebar}
              style={{
                backgroundColor: "#ffedd5",
                border: "1px solid #fed7aa",
                color: "#ea580c",
                cursor: "pointer",
                padding: "0.55rem",
                borderRadius: "0.75rem",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                transition: "all 0.15s ease",
                boxShadow: "0 1px 3px rgba(234, 88, 12, 0.08)",
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.backgroundColor = "#fed7aa";
                e.currentTarget.style.transform = "scale(1.05)";
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.backgroundColor = "#ffedd5";
                e.currentTarget.style.transform = "scale(1)";
              }}
              title="Expand sidebar"
            >
              <Menu size={18} />
            </button>
          )}
        </div>

        {/* Navigation Links */}
        <nav style={{ flex: 1, padding: "1rem 0.75rem", overflowY: "auto" }}>
          {!sidebarCollapsed && (
            <p style={{ margin: "0 0 0.5rem 0.5rem", fontSize: "0.6875rem", fontWeight: "700", color: "#a8a29e", textTransform: "uppercase", letterSpacing: "0.05em" }}>
              Main Navigation
            </p>
          )}

          <div style={{ display: "flex", flexDirection: "column", gap: "0.375rem" }}>
            {navItems.map((item, idx) => {
              const isActive = location.pathname === item.path;
              const Icon = item.icon;

              return (
                <Link
                  key={idx}
                  to={item.path}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "0.75rem",
                    padding: sidebarCollapsed ? "0.625rem" : "0.625rem 0.875rem",
                    borderRadius: "0.625rem",
                    backgroundColor: isActive ? "#fff7ed" : "transparent",
                    color: isActive ? "#09090b" : "#3f3f46",
                    border: isActive ? "1px solid #fed7aa" : "1px solid transparent",
                    borderLeft: isActive ? "3.5px solid #ea580c" : "3.5px solid transparent",
                    textDecoration: "none",
                    fontSize: "0.875rem",
                    fontWeight: isActive ? "700" : "500",
                    transition: "all 0.15s ease",
                    justifyContent: sidebarCollapsed ? "center" : "flex-start",
                  }}
                  onMouseEnter={(e) => {
                    if (!isActive) {
                      e.currentTarget.style.backgroundColor = "#f4f4f5";
                      e.currentTarget.style.color = "#09090b";
                    }
                  }}
                  onMouseLeave={(e) => {
                    if (!isActive) {
                      e.currentTarget.style.backgroundColor = "transparent";
                      e.currentTarget.style.color = "#3f3f46";
                    }
                  }}
                  title={sidebarCollapsed ? item.name : undefined}
                >
                  <Icon size={18} style={{ flexShrink: 0, color: isActive ? "#ea580c" : "#71717a" }} />
                  {!sidebarCollapsed && (
                    <div style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                      <span>{item.name}</span>
                    </div>
                  )}
                </Link>
              );
            })}
          </div>
        </nav>

        {/* Role Identity Pill at Bottom of Sidebar */}
        <div style={{ padding: "0.875rem", borderTop: "1px solid #ebe5dc", backgroundColor: "#faf8f5" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "0.625rem", justifyContent: sidebarCollapsed ? "center" : "flex-start" }}>
            <div
              style={{
                width: "32px",
                height: "32px",
                borderRadius: "50%",
                backgroundColor: "#fff7ed",
                border: "1.5px solid #ea580c",
                color: "#ea580c",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: "0.8125rem",
                fontWeight: "800",
                flexShrink: 0,
                boxShadow: "0 2px 4px rgba(234, 88, 12, 0.12)",
              }}
            >
              {user?.full_name ? user.full_name.charAt(0).toUpperCase() : "U"}
            </div>
            {!sidebarCollapsed && (
              <div style={{ overflow: "hidden" }}>
                <span style={{ fontSize: "0.8125rem", fontWeight: "700", color: "#1c1917", display: "block", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                  {user?.full_name || "User"}
                </span>
                <span style={{ fontSize: "0.6875rem", color: "#78716c", display: "block" }}>
                  {getRoleLabel()}
                </span>
              </div>
            )}
          </div>
        </div>
      </aside>

      {/* =====================================================================
          2. Right Body Container: Top Bar + Content
      ===================================================================== */}
      <div style={{ flex: 1, display: "flex", flexDirection: "column", minWidth: 0 }}>
        {/* Top Header Bar */}
        <header
          style={{
            backgroundColor: "#ffffff",
            borderBottom: "1px solid #ebe5dc",
            padding: "0.75rem 2rem",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            boxShadow: "0 1px 3px rgba(120, 80, 40, 0.02)",
            position: "sticky",
            top: 0,
            zIndex: 100,
          }}
        >
          {/* Breadcrumb / Current View */}
          <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
            <span style={{ fontSize: "0.8125rem", color: "#78716c", fontWeight: "500" }}>Portal</span>
            <ChevronRight size={14} color="#a8a29e" />
            <span style={{ fontSize: "0.8125rem", color: "#1c1917", fontWeight: "700" }}>
              {getBreadcrumbTitle()}
            </span>
          </div>

          {/* Top Actions: Notification Bell + Divider + Executive Profile + Sign Out */}
          <div style={{ display: "flex", alignItems: "center", gap: "0.875rem" }}>
            <NotificationBell />

            {/* Subtle Divider */}
            <div style={{ width: "1px", height: "24px", backgroundColor: "#e7e2da" }} />

            {/* Executive Profile Capsule (Orange & Black Theme) */}
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "0.625rem",
                padding: "0.35rem 0.85rem 0.35rem 0.45rem",
                backgroundColor: "#ffffff",
                borderRadius: "0.75rem",
                border: "1px solid #e4e4e7",
                boxShadow: "0 1px 3px rgba(0, 0, 0, 0.04)",
                transition: "all 0.15s ease",
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.borderColor = "#fed7aa";
                e.currentTarget.style.boxShadow = "0 2px 6px rgba(234, 88, 12, 0.08)";
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.borderColor = "#e4e4e7";
                e.currentTarget.style.boxShadow = "0 1px 3px rgba(0, 0, 0, 0.04)";
              }}
            >
              {/* Profile Monogram with Status Indicator */}
              <div style={{ position: "relative", flexShrink: 0 }}>
                <div
                  style={{
                    width: "32px",
                    height: "32px",
                    borderRadius: "50%",
                    backgroundColor: "#ffedd5",
                    border: "1.5px solid #ea580c",
                    color: "#ea580c",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontSize: "0.875rem",
                    fontWeight: "700",
                    boxShadow: "0 1px 3px rgba(234, 88, 12, 0.1)",
                  }}
                >
                  {user?.full_name ? user.full_name.charAt(0).toUpperCase() : "U"}
                </div>
                <span
                  style={{
                    position: "absolute",
                    bottom: "-1px",
                    right: "-1px",
                    width: "8px",
                    height: "8px",
                    borderRadius: "50%",
                    backgroundColor: "#10b981",
                    border: "1.5px solid #ffffff",
                  }}
                  title="Active"
                />
              </div>

              {/* Name & Roll No / Role Chip */}
              <div style={{ lineHeight: "1.2" }}>
                <div style={{ display: "flex", alignItems: "center", gap: "0.375rem" }}>
                  <span style={{ fontSize: "0.8125rem", fontWeight: "700", color: "#1c1917", letterSpacing: "-0.01em" }}>
                    {user?.full_name || "User"}
                  </span>
                  <span
                    style={{
                      fontSize: "0.625rem",
                      fontWeight: "700",
                      padding: "0.1rem 0.35rem",
                      borderRadius: "4px",
                      backgroundColor: "#ffedd5",
                      color: "#c2410c",
                      border: "1px solid #fed7aa",
                      textTransform: "uppercase",
                      letterSpacing: "0.03em",
                    }}
                  >
                    {user?.role === "accounts" ? "Accounts" : user?.role === "admin" ? "Admin" : "Student"}
                  </span>
                </div>
                <span style={{ fontSize: "0.6875rem", color: "#78716c", fontWeight: "500", display: "block" }}>
                  {user?.reg_no || user?.email}
                </span>
              </div>
            </div>

            {/* Warm White & Orange Sign Out Button */}
            <button
              onClick={handleLogout}
              style={{
                display: "flex",
                alignItems: "center",
                gap: "0.4rem",
                padding: "0.45rem 0.85rem",
                backgroundColor: "#ffffff",
                color: "#c2410c",
                border: "1px solid #fed7aa",
                borderRadius: "0.625rem",
                fontSize: "0.8125rem",
                fontWeight: "700",
                cursor: "pointer",
                transition: "all 0.15s ease",
                boxShadow: "0 1px 3px rgba(120, 80, 40, 0.04)",
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.backgroundColor = "#fff7ed";
                e.currentTarget.style.borderColor = "#fdba74";
                e.currentTarget.style.color = "#9a3412";
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.backgroundColor = "#ffffff";
                e.currentTarget.style.borderColor = "#fed7aa";
                e.currentTarget.style.color = "#c2410c";
              }}
              title="Sign out of system"
            >
              <LogOut size={14} style={{ color: "#ea580c" }} />
              <span>Sign Out</span>
            </button>
          </div>
        </header>

        {/* Main Content Area */}
        <main style={{ flex: 1, padding: "0 0 2rem 0" }}>
          {children ? children : <Outlet />}
        </main>
      </div>
    </div>
  );
};

export default Layout;

