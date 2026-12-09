/**
 * Universal Login Page for UniGo.
 * Authenticates students, accounts officers, and transport admins.
 * Styled in the warm orange, white, and peach theme with a low-opacity background logo watermark.
 */

import React, { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { AlertCircle, ArrowRight } from "lucide-react";
import API from "../api/client";
import { useAuth } from "../context/AuthContext";
import UniGoLogo from "../components/UniGoLogo";

export const Login = () => {
  const navigate = useNavigate();
  const { user, login } = useAuth();

  // If already authenticated, redirect straight to their portal
  useEffect(() => {
    if (user) {
      if (user.role === "admin") {
        navigate("/admin", { replace: true });
      } else if (user.role === "accounts") {
        navigate("/accounts", { replace: true });
      } else {
        navigate("/student", { replace: true });
      }
    }
  }, [user, navigate]);

  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const response = await API.post("/auth/login", {
        identifier: identifier.trim(),
        password: password,
      });

      const { access_token, user } = response.data;
      login(access_token, user);

      // Dynamic redirect based on user role
      if (user.role === "admin") {
        navigate("/admin");
      } else if (user.role === "accounts") {
        navigate("/accounts");
      } else {
        navigate("/student");
      }
    } catch (err) {
      const detail = err.response?.data?.detail;
      setError(detail || "Invalid login credentials. Please verify your details.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      style={{
        minHeight: "100vh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: "#faf8f5",
        padding: "1.5rem",
      }}
    >
      {/* =====================================================================
          Main Login Card
      ===================================================================== */}
      <div
        style={{
          backgroundColor: "#ffffff",
          borderRadius: "1rem",
          border: "1px solid #ebe5dc",
          padding: "2.5rem 2.25rem",
          width: "100%",
          maxWidth: "420px",
          boxShadow: "0 4px 20px rgba(120, 80, 40, 0.06), 0 1px 3px rgba(120, 80, 40, 0.04)",
          position: "relative",
          zIndex: 1,
        }}
      >
        {/* Brand Header */}
        <div style={{ textAlign: "center", marginBottom: "1.75rem" }}>
          {/* Official UniGo Emblem Logo */}
          <div style={{ display: "flex", justifyContent: "center", marginBottom: "0.875rem" }}>
            <UniGoLogo size={120} />
          </div>
          <h1
            style={{
              margin: "0 0 0.25rem 0",
              fontSize: "1.75rem",
              fontWeight: "700",
              color: "#1c1917",
              letterSpacing: "-0.02em",
              lineHeight: "1.2",
            }}
          >
            UniGo
          </h1>

          <p
            style={{
              margin: "0 0 0.5rem 0",
              color: "#78716c",
              fontSize: "0.875rem",
              lineHeight: "1.4",
            }}
          >
            Campus Transport & Fee Management Portal
          </p>

          <span
            style={{
              display: "inline-block",
              fontSize: "0.6875rem",
              fontWeight: "700",
              color: "#c2410c",
              backgroundColor: "#ffedd5",
              border: "1px solid #fed7aa",
              padding: "0.15rem 0.6rem",
              borderRadius: "9999px",
              letterSpacing: "0.04em",
              textTransform: "uppercase",
            }}
          >
            FAST-NUCES CFD Campus
          </span>
        </div>

        {/* Error Feedback Box */}
        {error && (
          <div
            style={{
              backgroundColor: "#fff7ed",
              border: "1px solid #fed7aa",
              color: "#c2410c",
              padding: "0.75rem 1rem",
              borderRadius: "0.5rem",
              fontSize: "0.8125rem",
              marginBottom: "1.25rem",
              display: "flex",
              alignItems: "center",
              gap: "0.5rem",
              lineHeight: "1.4",
            }}
          >
            <AlertCircle size={16} style={{ flexShrink: 0 }} />
            <span>{error}</span>
          </div>
        )}

        {/* Login Form */}
        <form onSubmit={handleSubmit}>
          <div style={{ marginBottom: "1.25rem" }}>
            <label
              htmlFor="login-identifier"
              style={{
                display: "block",
                fontSize: "0.75rem",
                fontWeight: "600",
                color: "#78716c",
                textTransform: "uppercase",
                letterSpacing: "0.04em",
                marginBottom: "0.35rem",
              }}
            >
              Roll No or Email Address
            </label>
            <input
              id="login-identifier"
              type="text"
              required
              placeholder="e.g. 23F-0787 or admin@unigo.test"
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              style={{
                width: "100%",
                padding: "0.65rem 0.875rem",
                backgroundColor: "#faf8f5",
                border: "1px solid #ebe5dc",
                borderRadius: "0.5rem",
                fontSize: "0.875rem",
                color: "#1c1917",
                outline: "none",
                transition: "all 0.15s ease",
                boxSizing: "border-box",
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

          <div style={{ marginBottom: "1.5rem" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.35rem" }}>
              <label
                htmlFor="login-password"
                style={{
                  fontSize: "0.75rem",
                  fontWeight: "600",
                  color: "#78716c",
                  textTransform: "uppercase",
                  letterSpacing: "0.04em",
                }}
              >
                Password
              </label>
            </div>
            <input
              id="login-password"
              type="password"
              required
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              style={{
                width: "100%",
                padding: "0.65rem 0.875rem",
                backgroundColor: "#faf8f5",
                border: "1px solid #ebe5dc",
                borderRadius: "0.5rem",
                fontSize: "0.875rem",
                color: "#1c1917",
                outline: "none",
                transition: "all 0.15s ease",
                boxSizing: "border-box",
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

          <button
            type="submit"
            disabled={loading}
            style={{
              width: "100%",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: "0.5rem",
              padding: "0.75rem",
              backgroundColor: "#c2410c",
              color: "#ffffff",
              border: "none",
              borderRadius: "0.5rem",
              fontSize: "0.875rem",
              fontWeight: "600",
              cursor: loading ? "not-allowed" : "pointer",
              boxShadow: "0 2px 8px rgba(194, 65, 12, 0.25)",
              transition: "all 0.15s ease",
            }}
            onMouseEnter={(e) => {
              if (!loading) e.currentTarget.style.backgroundColor = "#9a3412";
            }}
            onMouseLeave={(e) => {
              if (!loading) e.currentTarget.style.backgroundColor = "#c2410c";
            }}
          >
            {loading ? (
              <span>Authenticating...</span>
            ) : (
              <>
                <span>Sign In</span>
                <ArrowRight size={15} />
              </>
            )}
          </button>
        </form>

        {/* Footer Navigation */}
        <div style={{ marginTop: "1.5rem", textAlign: "center", fontSize: "0.8125rem", color: "#78716c" }}>
          <span>New student? </span>
          <Link
            to="/register"
            style={{
              color: "#c2410c",
              fontWeight: "600",
              textDecoration: "none",
              transition: "color 0.15s ease",
            }}
            onMouseEnter={(e) => (e.target.style.color = "#9a3412")}
            onMouseLeave={(e) => (e.target.style.color = "#c2410c")}
          >
            Register for Transport →
          </Link>
        </div>
      </div>
    </div>
  );
};

export default Login;
